import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {webcrypto} from 'node:crypto';

function setup({live,mismatch,multi,retry}={}){
  const calls=[], opened=[], titles=[], clicks={};
  const key='rzp_test_example';
  const request=async (url,opts)=>{
    if(url==='/payment/checkout-config') return {testMode:!live,key};
    calls.push(opts);
    if(opts.method==='PATCH'){
      if(retry && calls.length===2) throw Object.assign(Error('Lost response'), {status:retry===503?503:0});
      return {};
    }
    return {result:multi?[{_id:'a'},{_id:'b'}]:{_id:'a'},key:mismatch?'rzp_test_other':key,
      payment:{id:'order_sample',amount:107093,currency:'INR'}};
  };
  const ctx={crypto:webcrypto,actions:{},setTimeout:fn=>fn(), InstantApiClient:{request,getSession:()=>({authenticated:true,user:{_id:'u'}})},
    InstantIntegration:{loadUserBookings:async()=>{},toast(){}},state:{tierQty:{a:1,b:1}},view:{},
    current:()=>({id:'e',tiers:(multi?['a','b']:['a']).map(_id=>({_id,ticketPrice:999}))}),
    $:id=>({addEventListener:(_,fn)=>clicks[id]=fn}),popup:title=>titles.push(title),escapeHTML:String,icon:String,closeSheet(){},
    Razorpay:class{constructor(options){this.options=options} on(){} open(){opened.push(this.options)}}};
  ctx.window=ctx;
  for(const name of ['endpoints','services','payment']) vm.runInNewContext(fs.readFileSync('api/'+name+'.js','utf8'),ctx);
  return {calls,opened,titles,clicks,start:ctx.InstantPayment.startCheckout};
}
for(const flag of ['live','mismatch']) test('blocks '+flag,async()=>{
  const app=setup({[flag]:true});
  await app.start();
  assert.equal(app.calls.length,flag==='live'?0:1);
  assert.equal(app.opened.length,0);
});
for(const multi of [false,true]) test('retry confirmation, multi='+multi,async()=>{
  const app=setup({multi,retry:true});
  await app.start();
  const opts=app.opened[0];
  assert.equal(opts.key,'rzp_test_example');
  assert.equal(opts.order_id,'order_sample');
  assert.equal(opts.amount,107093);
  await opts.handler({razorpay_order_id:opts.order_id,razorpay_payment_id:'pay_sample',razorpay_signature:'stub'});
  await app.clicks['#rzpResumeBtn']();
  assert.equal(app.titles.at(-1),'Booking Confirmed');
  assert.equal(app.opened.length,1);
  assert.deepEqual(app.calls.map(c=>c.method),['POST','PATCH','PATCH']);
  const id=app.calls[0].headers['Idempotency-Key'];
  assert.ok(id && app.calls.every(c=>c.auth && c.headers['Idempotency-Key']===id));
  const body=app.calls[2].body;
  assert.equal(multi?body.updates[1].bookingId:body.bookingId,multi?'b':'a');
});

for(const multi of [false,true]) test('503 retries the same proof without reopening checkout, multi='+multi,async()=>{
  const app=setup({multi,retry:503});
  await app.start();
  const opts=app.opened[0];
  await opts.handler({razorpay_order_id:opts.order_id,razorpay_payment_id:'pay_sample',razorpay_signature:'stub'});
  assert.equal(app.titles.at(-1),'Booking Confirmed');
  assert.equal(app.opened.length,1);
  assert.deepEqual(app.calls.map(c=>c.method),['POST','PATCH','PATCH']);
  assert.deepEqual(app.calls[1].body,app.calls[2].body);
  assert.equal(new Set(app.calls.map(c=>c.headers['Idempotency-Key'])).size,1);
});
