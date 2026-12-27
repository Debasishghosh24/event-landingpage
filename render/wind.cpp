// Input 1600x1000 RGB24, output 240 RGB24 frames at 24 fps
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <random>
using namespace std;
constexpr int W=1600,H=1000;
struct RGB{unsigned char v[3];};
RGB src[H][W],out[H][W];
float clamp1(float a){return clamp(a,0.f,1.f);}
float smooth(float v){v=clamp1(v);return v*v*(3-2*v);}
struct Blade{int x,y;float length,lean,phase,alpha;};
int main(){
 fread(src,1,sizeof src,stdin);
 std::mt19937 gen(11);auto rnd=[&](){return gen()/4294967296.f;};
 vector<Blade> grass;
 for(int y=620;y<1000;y++)for(int i=0;i<160;i++){
 int x=rnd()*1599;float depth=clamp1((y-620)/380.f);
 if(src[y][x].v[2]<100)grass.push_back({x,y,(4+17*depth*depth)*(.45f+rnd()*.65f),rnd()-.42f,rnd()*6,.12f+.27f*rnd()});}
 for(int f=0;f<240;f++){
 float t=f/240.f,a=t*6.2831853f,k=smooth(t);
 for(int y=0;y<H;y++){
 float sky=smooth((605-y)/48.f),d=(32+26*sin(y*.012f))*sky;
 float v=sin(y*.097f+3*a);
 for(int x=0;x<W;x++){
 auto sample=[&](float xx,int c){xx=abs(xx);if(xx>1599)xx=3198-xx;int i=xx;float u=xx-i;return src[y][i].v[c]*(1-u)+src[y][min(i+1,1599)].v[c]*u;};
 if(sky>0){
 for(int c=0;c<3;c++)out[y][x].v[c]=round((1-k)*sample(x-d*t,c)+k*sample(x+d*(1-t),c));
 }else{
 float depth=smooth((y-600)/400.f),gust=sinf(2*a-x*.015f-y*.024f+v*.45f);
 float gain=1+depth*.046f*gust;
 for(int c=0;c<3;c++)out[y][x].v[c]=min(255.f,src[y][x].v[c]*gain+.5f);
 }
 }}
 for(auto b:grass){
 float wind=.52f*sinf(2*a-b.x*.015f-b.y*.024f)+.17f*sinf(5*a+b.phase);
 float l=b.length/sqrtf(1+wind*wind*.6f);
 for(int j=0;j<l;j++){
 float u=j/l,xx=b.x+j*(b.lean+u*wind);int x=floor(xx);
 if(x<0||x>=W-1)continue;
 for(int q=0;q<2;q++){
 float w=b.alpha*(1-abs(xx-x-q))*(1-u*u);
 for(int c=0;c<3;c++){
 auto &p=out[b.y-j][x+q].v[c];
 p+=w*(min(255.f,src[b.y][b.x].v[c]*(.68f+u*.85f)+u*15)-p);
 }
 }}}
 fwrite(out,1,sizeof out,stdout);
 }}
