import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

const index=await readFile(new URL('../index.html',import.meta.url),'utf8');
const a=index.indexOf('  const slug = "kuma_no_fpsagashi";');
const b=index.indexOf('  const playStarts = createPlayStartHandoff',a);
assert.ok(a>=0&&b>a,'cannot locate the actual handoff in the built HTML');
const create=Function(index.slice(a,b)+'\nreturn createPlayStartHandoff;')();
const key='kuma_no_fpsagashi:play-start-handoff:v1:';
const uuid='45baac3c-e4f5-4205-85cd-59022c441901';
let clock=Date.parse('2026-12-06T14:59:59Z');
const realStart=clock;
function fake(storage) {
  return Object.assign(new EventTarget(),{
    localStorage:{length:0,key(i){return [...storage.keys()][i]},getItem(k){return storage.get(k)??null;},
      setItem(k,v){storage.set(k,v);},removeItem(k){storage.delete(k);}},
    navigator:{onLine:true},crypto:{randomUUID:()=>uuid},clearTimeout(){},setTimeout(){return 0;},
  });
}
function reopen(storage) {
  const v=fake(storage);
  Object.defineProperty(v.localStorage,'length',{get:()=>storage.size});
  return v;
}
test('actual inline handoff keeps original UUID and start on first import failure, then retries',async()=>{
  const storage=new Map(), attempts=[], accepted=[];
  const page=create(reopen(storage),{enabled:true,now:()=>clock,load:async i=>{
    attempts.push(i);
    if(i===0)throw new Error('import refused');
    return {PLAY_START_DURABLE_HANDOFF:1,recordPlayStart(slug,opts){accepted.push([slug,opts]);return true;}};
  }});
  page.record();
  await page.flush();
  assert.deepEqual(attempts,[0]);
  assert.deepEqual(JSON.parse(storage.get(key+uuid)),{startedAt:realStart,legacyAttempted:false});
  clock+=31000;
  await page.flush();
  assert.deepEqual(attempts,[0,1]);
  assert.deepEqual(accepted,[['kuma_no_fpsagashi',{id:uuid,mode:'default',startedAt:realStart}]]);
  assert.equal(storage.size,0);
});
test('an old one-argument script receives no UUID-blind call; ID-aware old owner is tried at most once',async()=>{
  clock=realStart;
  const storage=new Map(), recorded=[];
  const page=create(reopen(storage),{enabled:true,now:()=>clock,load:async i=>i===0?
    {recordPlayStart(slug){assert.fail('old function ignores the UUID: '+slug);}}:
    {recordPlayStart(slug,opts){recorded.push([slug,opts]);}}});
  page.record(uuid);
  await page.flush();
  assert.equal(JSON.parse(storage.get(key+uuid)).legacyAttempted,false);
  clock+=31000;
  await page.flush();
  assert.equal(recorded.length,1);
  assert.equal(JSON.parse(storage.get(key+uuid)).legacyAttempted,true);
  const oldAgain=create(reopen(storage),{enabled:true,now:()=>clock,load:async()=>({
    recordPlayStart(slug,opts){assert.fail('old UUID reissued '+slug+opts.id);}
  })});
  await oldAgain.flush();
  const ack=(flag)=>create(reopen(storage),{enabled:true,now:()=>clock,load:async()=>({
    PLAY_START_DURABLE_HANDOFF:1,recordPlayStart(slug,opts){recorded.push([slug,opts]);return flag;}
  })});
  await ack(false).flush();
  assert.equal(storage.size,1);
  await ack(true).flush();
  assert.deepEqual(recorded,[
    ['kuma_no_fpsagashi',{id:uuid,mode:'default',startedAt:realStart}],
    ['kuma_no_fpsagashi',{id:uuid,mode:'default',startedAt:realStart,legacyOwned:true}],
    ['kuma_no_fpsagashi',{id:uuid,mode:'default',startedAt:realStart,legacyOwned:true}],
  ]);
  assert.equal(storage.size,0);
});
