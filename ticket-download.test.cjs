const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('download escapes XML in ticket fields and QR links', async () => {
  let file;
  const context = {
    Blob, URL: {createObjectURL(blob){ file = blob; return 'blob:test'; }},
    document: {createElement: () => ({click(){}, remove(){}}), body: {append(){}}},
    setTimeout(){}
  };
  vm.runInNewContext(fs.readFileSync(__dirname + '/tickets.js','utf8') +
    ';listings.push({title:"Arts & Music",location:"Hall <A>",date:"Today",time:"8PM"})', context);
  context.downloadTicket({event:0,id:'HC&1',qty:[1,0],total:100,paid:100,method:0,shares:[100],
    _api:{_raw:{qr:'https://example.org/?a=1&b="2"'}}});
  const svg = await file.text();
  assert.ok(svg.includes('Arts &amp; Music'));
  assert.ok(svg.includes('Hall &lt;A&gt;'));
  assert.ok(svg.includes('HC&amp;1'));
  assert.ok(svg.includes('href="https://example.org/?a=1&amp;b=&quot;2&quot;"'));
});
