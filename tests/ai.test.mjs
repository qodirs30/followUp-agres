import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAT_MODELS, generateWithFallback } from '../server/aiService.js';
import handler from '../api/chat.js';
const ok = () => Response.json({candidates:[{content:{parts:[{text:'Jawaban uji'}]}}]});
function run(sequence) {
  const calls=[], waits=[];
  const result=generateWithFallback(CHAT_MODELS,{contents:[]},{key:'test-only',wait:async ms=>waits.push(ms), request:async(url,init)=>{
    assert.equal(init.headers['x-goog-api-key'],'test-only'); assert.ok(!url.includes('test-only'));
    calls.push(url.split('/').pop().split(':')[0]);const n=sequence.shift(); if(n instanceof Error) throw n;
    return n===200?ok():new Response(null,{status:n});
  }});
  return {result,calls,waits};
}
test('chat priority and bounded backoff on rate limit, overload and timeout', async()=>{
  const r=run([429,503,new DOMException('timeout','TimeoutError'),200]);
  assert.equal(await r.result,'Jawaban uji'); assert.deepEqual(r.calls,['gemini-3.5-flash-lite','gemma-4-31b-it','gemini-4-hydrogen','gemini-3.8-flash']);assert.deepEqual(r.waits,[1000,2000,2000]);
});
test('unavailable model skipped; stop immediately on success or bad credentials',async()=>{
  const r=run([404,200]);assert.equal(await r.result,'Jawaban uji');assert.equal(r.calls.length,2);assert.deepEqual(r.waits,[]);
  const bad=run([403]);await assert.rejects(bad.result,/konfigurasi/);assert.equal(bad.calls.length,1);
});
test('all transient failures return safe exhaustion message',async()=>{
  const r=run([500,429,503,429]);await assert.rejects(r.result,/Coba lagi/);assert.equal(r.calls.length,4);
});
test('missing server key prevents upstream requests',async()=>{
  await assert.rejects(generateWithFallback(CHAT_MODELS,{}, {key:'',request:assert.fail}),/konfigurasi/);
});
test('endpoint rejects invalid input locally without contacting Google',async()=>{
  for(const [method,body,expected] of [['GET',{},405],['POST',{message:' '},400],['POST',{message:'x'.repeat(4001)},400],['POST',{message:'tes',mode:'arbitrary'},400]]){
    let status;const res={setHeader(){},writeHead(n){status=n;return this;},end(s){assert.ok(JSON.parse(s).error);}};
    await handler({method,body,headers:{'content-type':'application/json'}},res);assert.equal(status,expected);
  }
});
