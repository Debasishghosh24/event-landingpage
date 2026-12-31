// Local static + same-origin /api/v1 proxy server for CORS-free development on localhost:8081.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = 8081;
const ROOT = path.resolve('event-landingpage');
const TARGET = 'https://tsc-event.vercel.app';
const MIME = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'application/javascript; charset=utf-8', '.mjs':'application/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml',
  '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.ttf':'font/ttf', '.webm':'video/webm'
};

function readPublicEnv(){
  const pub = { RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '' };
  for(const file of ['.env', '.env.example']){
    const envPath = path.join(ROOT, file);
    if(!pub.RAZORPAY_KEY_ID && fs.existsSync(envPath)){
      for(const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)){
        const m = line.match(/^\s*RAZORPAY_KEY_ID\s*=\s*(.+?)\s*$/);
        if(m) pub.RAZORPAY_KEY_ID = m[1].replace(/^['"]|['"]$/g, '');
      }
    }
  }
  return pub;
}

http.createServer(async (req, res) => {
  const pathname = (req.url || '/').split('?')[0];
  if(pathname === '/runtime-config.js'){
    const cfg = readPublicEnv();
    res.writeHead(200, { 'Content-Type':'application/javascript; charset=utf-8', 'Cache-Control':'no-store' });
    res.end(`window.INSTANT_CONFIG = Object.assign({}, window.INSTANT_CONFIG, ${JSON.stringify(cfg)});`);
    return;
  }
  if(pathname === '/api/v1' || pathname.startsWith('/api/v1/')){
    try {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const headers = { host: 'tsc-event.vercel.app', 'accept-encoding': 'identity' };
      for(const k of ['accept','authorization','content-type','cookie','idempotency-key','x-requested-with']){
        if(req.headers[k]) headers[k] = req.headers[k];
      }
      const upstream = await fetch(TARGET + req.url, { method: req.method, headers, body, signal: AbortSignal.timeout(25000) });
      const buf = Buffer.from(await upstream.arrayBuffer());
      const outHeaders = {};
      upstream.headers.forEach((v, k) => {
        const lk = k.toLowerCase();
        if(!['content-length','content-encoding','transfer-encoding','set-cookie'].includes(lk)) outHeaders[k] = v;
      });
      const cookies = upstream.headers.getSetCookie ? upstream.headers.getSetCookie() : [];
      if(cookies.length){
        // Allow localhost HTTP to store Secure/Domain cookies during local proxy dev.
        outHeaders['set-cookie'] = cookies.map(c => c.replace(/;\s*Secure/gi, '').replace(/;\s*Domain=[^;]+/gi, ''));
      }
      outHeaders['content-length'] = String(buf.length);
      res.writeHead(upstream.status, outHeaders);
      res.end(buf);
    } catch (e){
      res.writeHead(502, { 'Content-Type':'application/json' });
      res.end(JSON.stringify({ message: 'Proxy error: ' + e.message }));
    }
    return;
  }
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.resolve(ROOT, rel);
  if(!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()){
    res.writeHead(404, { 'Content-Type':'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}).listen(PORT, () => console.log(`Dev proxy serving ${ROOT} + /api/v1 -> ${TARGET} on http://localhost:${PORT}`));
