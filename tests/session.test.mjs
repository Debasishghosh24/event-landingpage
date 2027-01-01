import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function createClient(){
  const events = {}, calls = [], timers = new Map();
  let status = 503, id = 'customer', now = 1000;
  const addEventListener = (key, callback) => { events[key] = callback; };
  const ctx = {
    InstantApiConfig: { BASE_URL: '/api/v1', TIMEOUT_MS: 15000, STATUS_ERRORS: {} },
    Date: { now: () => now }, AbortController, FormData,
    setTimeout: (fn, ms) => { timers.set(fn,ms); return fn; }, clearTimeout: fn => timers.delete(fn),
    navigator: { locks: { request: (_,fn) => fn() } },
    localStorage: {getItem: () => '1'}, document: {hidden:false, addEventListener}, addEventListener,
    fetch: async url => {
      calls.push(url);
      if(!status) throw Error('offline');
      return Response.json({token:'renewed',result:{_id:id},expiresIn:900},{status});
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync('api/client.js','utf8'),ctx);
  return {client:ctx.InstantApiClient,events,calls,timers,advance:ms=>now+=ms,
    respond:(code,user='customer')=>{status=code;id=user;}};
}

test('failed boot retains sign-in hint and retries, then schedules proactive refresh',async()=>{
  const app=createClient(), client=app.client;
  await Promise.all([client.refreshAccessToken(),client.refreshAccessToken()]);
  assert.deepEqual(app.calls,['/api/v1/auth/refresh?sessionPortal=user']);
  assert.equal(client.getSession().status,'checking');
  assert.equal(app.timers.get(client.refreshAccessToken),1000);
  app.respond(200);
  app.advance(1000);
  app.events.online();
  await client.refreshAccessToken();
  assert.equal(client.getSession().authenticated,true);
  assert.equal(app.timers.get(client.refreshAccessToken),780000);
  app.respond(0);
  await client.refreshAccessToken();
  assert.equal(client.getSession().token,'renewed');
  app.advance(1000);
  app.respond(401);
  await client.refreshAccessToken();
  assert.equal(client.getSession().status,'guest');
  assert.equal(app.timers.size,0);
});

test('refresh cannot switch customers or undo logout',async()=>{
  const {client,respond}=createClient();
  client.setSession({_id:'customer'},'original',900);
  respond(200,'other');
  await client.refreshAccessToken();
  assert.equal(client.getSession().authenticated,false);
  respond(200);
  const pending=client.refreshAccessToken();
  client.clearSession();
  await pending;
  assert.equal(client.getSession().authenticated,false);
});
