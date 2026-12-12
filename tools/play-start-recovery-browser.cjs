const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {resolve}=require('node:path');
const {chromium,webkit}=require('playwright');
const origin='https://chameleonjp-lab.github.io';
const begin=Date.parse('2026-12-06T14:59:59Z');
const id='93f1e99b-1546-4a6f-8870-001123456789';
const modernId='93f1e99b-1546-4a6f-8870-001123456790';
const root=resolve(__dirname,'..');
const dbName='chameleonjp-lab:pre-client-start-backup:v1:kuma_no_fpsagashi';
async function main(){
 const engine=process.env.BROWSER_ENGINE==='webkit'?webkit:chromium;
 const browser=await (engine===webkit?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}));
 const context=await browser.newContext({serviceWorkers:'block'});
 const unexpected=[];
 try{
  const source=await readFile(resolve(root,'index.html'),'utf8');
  const start=source.indexOf('  const slug = "kuma_no_fpsagashi";');
  const finish=source.indexOf('  const playStarts = createPlayStartHandoff(window);',start);
  assert.ok(start>=0 && finish>start);
  const body=source.slice(start,finish);
  const html=`<script type="module">
   const createFixture=(() => {${body}
     return createPlayStartHandoff;
   })();
   window.calls=[];window.confirmed=[];window.loads=0;window.events={timers:0,storageReads:0};window.storageRetryCallbacks=[];
   window.handoff=createFixture({
    get localStorage(){if(window.denied)throw new DOMException('fixture denies storage','SecurityError');return window.localStorage;},
    location:{origin:window.location.origin,pathname:window.unofficial?'/preview/':'/kuma_no_fpsagashi/index.html'},
    get indexedDB(){window.events.storageReads++;if(window.blockFactory)throw new DOMException('fixture denies IndexedDB','SecurityError');return window.indexedDB;},crypto,navigator:{locks:window.navigator.locks,get onLine(){return !window.offline;}},document,
    addEventListener:window.addEventListener.bind(window),dispatchEvent:window.dispatchEvent.bind(window),
    clearTimeout(){},setTimeout(fn,delay){window.events.timers++;if(delay<15000)window.storageRetryCallbacks.push({fn,ms:delay});window.retry=fn;window.retryDelay=delay;return 1;},
   },{now:()=>window.clock,
      load:async()=>{
       window.loads++;
       if(window.pauseImport) await new Promise(resolve=>window.resumeImport=resolve);
       if(window.flaky && window.loads===1) throw new Error("Fixture first import stalled");
       const recordPlayStart=(slug,options)=>{
        const receipt={slug,options};window.calls.push(receipt);
        if(options.id===window.heldId){
         if(window.finishAck) return false;
         return new Promise(resolve=>window.finishAck=resolve);
        }
        if(options.id===window.deferId)throw Error('isolated receipt failure');
        if(!window.acknowledge)return false;
        window.confirmed.push(receipt);return true;
       };
       if(window.modern)recordPlayStart.durable=async (slug,options)=>{
         window.calls.push({slug,options});
         const committed=window.pauseImport || await new Promise(resolve=>window.finishSharedSave=resolve);
         if(committed)window.confirmed.push({slug,options});
         return committed;
       };
       return {PLAY_START_DURABLE_HANDOFF:1,recordPlayStart};
      }
   });
   </script>`;
  await context.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin===origin){
    if(u.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:html});
    if(u.pathname==='/favicon.ico')return route.fulfill({status:204});
   }
   unexpected.push(u.href);return route.abort();
  });
  await context.addInitScript(({begin})=>{
   const p=new URLSearchParams(location.search);
   window.denied=p.has('denied');
   window.offline=p.has('offline');
   window.acknowledge=!p.has('later');
   window.modern=p.has('modern');
   window.flaky=p.has('flaky');
   window.pauseImport=p.has('pauseImport');
   window.blockFactory=p.has('blockFactory');
   window.unofficial=p.has('unofficial');
   window.blockProbe=p.has('blockProbe');
   window.blockCursor=p.has('blockCursor');
   if(window.blockCursor){
     const openCursor=IDBObjectStore.prototype.openCursor;
     IDBObjectStore.prototype.openCursor=function(...args){
       const request=openCursor.apply(this,args);
       if(window.blockCursor&&this.name==='receipts'&&this.transaction.db.name==='chameleonjp-lab:pre-client-start-backup:v1:kuma_no_fpsagashi')
         request.addEventListener('success',()=>this.transaction.abort(),{once:true});
       return request;
     };
   }
   if(window.blockProbe){
     const get=IDBObjectStore.prototype.get;
     IDBObjectStore.prototype.get=function(...args){
       if(window.blockProbe&&this.name==='receipts'&&this.transaction.db.name==='chameleonjp-lab:pre-client-start-backup:v1:kuma_no_fpsagashi')
         throw new DOMException('fixture blocks point read','InvalidStateError');
       return get.apply(this,args);
     };
   }
   window.clock=begin+(p.has('later')?120000:0);
  },{begin});
  async function open(query,settle=true){const page=await context.newPage();await page.goto(origin+'/fixture?'+query);await page.waitForFunction(()=>window.handoff);if(settle)await page.evaluate(()=>window.handoff.flush());return page;}
  const empty=await open('denied');
  assert.deepEqual(await empty.evaluate(()=>({calls,loads})),{calls:[],loads:0});
  await empty.close();

  const preview=await open('unofficial&blockFactory');
  await preview.evaluate(async id=>{handoff.record(id);await handoff.flush();},id);
  assert.deepEqual(await preview.evaluate(()=>({loads,calls,events})),{loads:0,calls:[],events:{timers:0,storageReads:0}});
  await preview.close();
  const first=await open('denied&offline');
  await first.evaluate(async id=>{handoff.record(id);await handoff.flush();},id);
  assert.deepEqual(await first.evaluate(()=>({calls,loads})),{calls:[],loads:0});
  await first.close();

  const resumed=await open('denied&later');
  const stored=page=>page.evaluate(async name=>{
   const req=indexedDB.open(name);
   const db=await new Promise((r,j)=>{req.onsuccess=()=>r(req.result);req.onerror=()=>j(req.error);});
   try{
    const q=db.transaction('receipts','readonly').objectStore('receipts').getAll();
    return await new Promise((r,j)=>{q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error);});
   }finally{db.close();}
  },dbName);
  assert.deepEqual((await stored(resumed)).map(JSON.parse),[{startedAt:begin,legacyAttempted:false}]);
  assert.deepEqual(await resumed.evaluate(()=>({calls,timers:events.timers})),{calls:[],timers:0});
  await resumed.evaluate(async()=>{
     window.denied=false;
     window.dispatchEvent(new Event('online'));
     await handoff.flush();
  });
  const receipt={slug:'kuma_no_fpsagashi',options:{id,mode:'default',startedAt:begin}};
  assert.deepEqual(await resumed.evaluate(()=>({calls,confirmed})),{calls:[receipt],confirmed:[]});
  assert.equal((await stored(resumed)).length,1,'no durable acknowledgment means backup stays');
  await resumed.evaluate(async()=>{
    window.acknowledge=true;
    await handoff.flush(); // immediate retry must respect backoff
  });
  assert.equal(await resumed.evaluate(()=>calls.length),1);
  await resumed.evaluate(async()=>{window.clock+=61_000;await handoff.flush();});
  assert.deepEqual(await resumed.evaluate(()=>({calls,confirmed})),{calls:[receipt,receipt],confirmed:[receipt]});
  assert.equal((await stored(resumed)).length,0);
  await resumed.close();
  const cleared=await open('later');
  assert.deepEqual(await cleared.evaluate(()=>({calls,loads})),{calls:[],loads:0});
  await cleared.close();
  const restricted=await open('denied&offline');
  await restricted.evaluate(async id=>{handoff.record(id);await handoff.flush();},modernId);
  await restricted.close();
  const modern=await open('denied&later&modern',false);
  await modern.waitForFunction(()=>typeof window.finishSharedSave==='function');
  assert.equal((await stored(modern)).length,1,'the sender must preserve its copy while the shared write is pending');
  const modernReceipt={slug:'kuma_no_fpsagashi',options:{id:modernId,mode:'default',startedAt:begin}};
  await modern.evaluate(async()=>{window.finishSharedSave(false);await handoff.flush();});
  assert.equal((await stored(modern)).length,1,'a shared write failure does not acknowledge or remove the original');
  await modern.waitForFunction(()=>events.timers>0,undefined,{timeout:5000});
  await modern.evaluate(()=>{window.clock+=61_000;void handoff.flush();});
  await modern.waitForFunction(()=>calls.length===2);
  await modern.evaluate(async()=>{window.finishSharedSave(true);await handoff.flush();});
  assert.deepEqual(await modern.evaluate(()=>({calls,confirmed,denied})),{calls:[modernReceipt,modernReceipt],confirmed:[modernReceipt],denied:true});
  assert.equal((await stored(modern)).length,0,'a committed shared write permits removing only the old copy');
  await modern.close();
  {
  // Tab B has already read the backup, but A commits before B acquires
  // the per-ID lock. The old cached receipt must not be transferred again.
  const raceId='93f1e99b-1546-4a6f-8870-0011234567c5';
  const seedRace=await open('denied&offline');
  await seedRace.evaluate(async id=>{handoff.record(id);await handoff.flush();},raceId);
  await seedRace.close();
  const stale=await open('denied&later&modern&pauseImport',false);
  await stale.waitForFunction(()=>typeof window.resumeImport==='function');
  const owner=await open('denied&later&modern',false);
  await owner.waitForFunction(()=>typeof window.finishSharedSave==='function');
  await owner.evaluate(async()=>{window.finishSharedSave(true);await handoff.flush();});
  assert.deepEqual(await owner.evaluate(()=>confirmed),[{slug:'kuma_no_fpsagashi',options:{id:raceId,mode:'default',startedAt:begin}}]);
  assert.deepEqual(await stored(owner),[]);
  await stale.evaluate(async()=>{window.resumeImport();await handoff.flush();});
  assert.deepEqual(await stale.evaluate(()=>calls),[],'stale tab must not submit the receipt after a different tab commits it');
  await owner.close();
  await stale.close();
  // A different value under the same key cannot be assumed to be the
  // previously read start. Retain it untouched and let a fresh tab read it.
  const conflictId='93f1e99b-1546-4a6f-8870-0011234567c6';
  const seedConflict=await open('denied&offline');
  await seedConflict.evaluate(async id=>{handoff.record(id);await handoff.flush();},conflictId);
  const conflicted=await open('denied&later&modern&pauseImport',false);
  await conflicted.waitForFunction(()=>typeof window.resumeImport==='function');
  const updated={startedAt:begin+1000,legacyAttempted:false};
  await seedConflict.evaluate(async ({name,id,value})=>{
    const req=indexedDB.open(name);
    const db=await new Promise((r,j)=>{req.onsuccess=()=>r(req.result);req.onerror=()=>j(req.error);});
    try {
      await new Promise((r,j)=>{
        const tx=db.transaction('receipts','readwrite');
        tx.oncomplete=r;tx.onabort=()=>j(tx.error);
        tx.objectStore('receipts').put(JSON.stringify(value),id);
      });
    } finally {db.close();}
  },{name:dbName,id:conflictId,value:updated});
  await conflicted.evaluate(async()=>{window.resumeImport();await handoff.flush();});
  assert.deepEqual(await conflicted.evaluate(()=>calls),[],'a changed on-disk identity must not use a stale snapshot');
  assert.deepEqual((await stored(seedConflict)).map(JSON.parse),[updated]);
  await conflicted.close();
  await seedConflict.close();
  const fresh=await open('denied&later&modern',false);
  await fresh.waitForFunction(()=>typeof window.finishSharedSave==='function');
  await fresh.evaluate(async()=>{window.finishSharedSave(true);await handoff.flush();});
  assert.deepEqual(await fresh.evaluate(()=>confirmed),[{slug:'kuma_no_fpsagashi',options:{id:conflictId,mode:'default',startedAt:begin+1000}}]);
  assert.deepEqual(await stored(fresh),[]);
  await fresh.close();
  console.log('PASS '+(engine===webkit?'WebKit':'Chromium')+': stale-tab commit not reissued; changed receipt kept and handed off by a fresh tab.');
  const unreadId='93f1e99b-1546-4a6f-8870-0011234567c7';
  const seedUnread=await open('denied&offline');
  await seedUnread.evaluate(async id=>{handoff.record(id);await handoff.flush();},unreadId);
  await seedUnread.close();
  const unread=await open('denied&later&modern&blockProbe');
  assert.deepEqual(await unread.evaluate(()=>calls),[],'a read failure is not a proof of absence');
  assert.deepEqual((await stored(unread)).map(JSON.parse),[{startedAt:begin,legacyAttempted:false}]);
  await unread.evaluate(()=>{window.blockProbe=false;window.clock+=61_000;void handoff.flush();});
  await unread.waitForFunction(()=>typeof window.finishSharedSave==='function');
  await unread.evaluate(async()=>{window.finishSharedSave(true);await handoff.flush();});
  assert.deepEqual(await unread.evaluate(()=>confirmed),[{slug:'kuma_no_fpsagashi',options:{id:unreadId,mode:'default',startedAt:begin}}]);
  assert.deepEqual(await stored(unread),[]);
  await unread.close();
  console.log('PASS '+(engine===webkit?'WebKit':'Chromium')+': locked point-read failure retains the receipt until the next successful handoff.');
  }
  const coldId='93f1e99b-1546-4a6f-8870-0011234567cd';
  const coldSeed=await open('denied&offline');
  await coldSeed.evaluate(async id=>{handoff.record(id);await handoff.flush();},coldId);
  await coldSeed.close();
  const cold=await open('denied&later&modern&blockFactory');
  assert.deepEqual(await cold.evaluate(()=>({loads,calls,delay:window.retryDelay??null})),{loads:0,calls:[],delay:15000},
    'cold boot cannot treat an inaccessible backup as empty');
  assert.equal((await stored(cold)).length,1);
  await cold.evaluate(async()=>{
    const armed=events.timers;
    window.clock+=14999;
    window.dispatchEvent(new Event('pageshow'));
    await handoff.flush();
    if(events.timers!==armed)throw Error('early page lifecycle must not slide the backup retry timer');
  });
  assert.equal(await cold.evaluate(()=>loads),0);
  await cold.evaluate(()=>{window.blockFactory=false;window.clock++;void window.retry();});
  await cold.waitForFunction(()=>typeof window.finishSharedSave==='function');
  await cold.evaluate(async()=>{window.finishSharedSave(true);await handoff.flush();});
  assert.deepEqual(await cold.evaluate(()=>confirmed),[{slug:'kuma_no_fpsagashi',options:{id:coldId,mode:'default',startedAt:begin}}]);
  assert.deepEqual(await stored(cold),[]);
  await cold.close();
  console.log('PASS: recovery after temporary IndexedDB denial retains pre-midnight identity');
  const partialId='93f1e99b-1546-4a6f-8870-0011234567ce';
  const safeId='93f1e99b-1546-4a6f-8870-0011234567cf';
  const partialSeed=await open('denied&offline');
  await partialSeed.evaluate(async id=>{handoff.record(id);await handoff.flush();},partialId);
  await partialSeed.evaluate(({partialId,safeId,begin})=>{
    const prefix='kuma_no_fpsagashi:play-start-handoff:v1:';
    localStorage.setItem(prefix+partialId,JSON.stringify({startedAt:begin+120000,legacyAttempted:false}));
    localStorage.setItem(prefix+safeId,JSON.stringify({startedAt:begin+120001,legacyAttempted:false}));
  },{partialId,safeId,begin});
  await partialSeed.close();
  const partial=await open('later&blockCursor');
  assert.deepEqual(await partial.evaluate(()=>({loads,delay:window.retryDelay})),{loads:0,delay:15000});
  await partial.evaluate(async()=>{window.clock+=15000;await window.retry();});
  assert.equal(await partial.evaluate(()=>window.retryDelay),30000);
  await partial.evaluate(async()=>{window.clock+=30000;await window.retry();});
  assert.equal(await partial.evaluate(()=>window.retryDelay),60000);
  assert.deepEqual(await partial.evaluate(()=>calls),[]);
  await partial.evaluate(async()=>{window.blockCursor=false;window.acknowledge=true;window.clock+=60000;await window.retry();});
  assert.deepEqual(await partial.evaluate(()=>confirmed),[{slug:'kuma_no_fpsagashi',options:{id:safeId,mode:'default',startedAt:begin+120001}}],
    'after a complete scan, send the unrelated record and not the conflicting copy');
  assert.deepEqual((await stored(partial)).map(JSON.parse),[{startedAt:begin,legacyAttempted:false}]);
  assert.equal(await partial.evaluate(id=>localStorage.getItem('kuma_no_fpsagashi:play-start-handoff:v1:'+id)!==null,partialId),true);
  await partial.evaluate(id=>localStorage.removeItem('kuma_no_fpsagashi:play-start-handoff:v1:'+id),partialId);
  await partial.close();
  const repaired=await open('');
  assert.deepEqual(await repaired.evaluate(()=>confirmed),[{slug:'kuma_no_fpsagashi',options:{id:partialId,mode:'default',startedAt:begin}}]);
  await repaired.close();
  console.log('PASS: failed scans wait 15/30/60 seconds; conflicting and independent receipts stay separate');
  const flakyId='93f1e99b-1546-4a6f-8870-001123456791';
  const seeded=await open('denied&offline');
  await seeded.evaluate(async id=>{handoff.record(id);await handoff.flush();},flakyId);
  await seeded.close();
  const flaky=await open('denied&later&modern&flaky');
  assert.deepEqual(await flaky.evaluate(()=>({loads,calls})),{loads:1,calls:[]});
  await flaky.waitForFunction(()=>events.timers>0,undefined,{timeout:5000});
  assert.equal((await stored(flaky)).length,1);
  await flaky.evaluate(async()=>{await handoff.flush();});
  assert.equal(await flaky.evaluate(()=>loads),1,'retry backoff stays in effect');
  await flaky.evaluate(()=>{window.clock+=61_000;void handoff.flush();});
  await flaky.waitForFunction(()=>typeof window.finishSharedSave==='function');
  await flaky.evaluate(async()=>{window.finishSharedSave(true);await handoff.flush();});
  assert.deepEqual(await flaky.evaluate(()=>confirmed),[{slug:'kuma_no_fpsagashi',options:{id:flakyId,mode:'default',startedAt:begin}}]);
  assert.equal((await stored(flaky)).length,0);
  // The game backup is now empty. The next home must still wake the
  // shared sender using its own pending outbox marker, not a new play.
  await flaky.evaluate(async()=>{
    async function seed(name,store,entry,keyPath){
      const req=indexedDB.open(name,1);
      req.onupgradeneeded=()=>req.result.createObjectStore(store,{keyPath});
      const db=await new Promise((r,j)=>{req.onsuccess=()=>r(req.result);req.onerror=()=>j(req.error);});
      try{
        const tx=db.transaction(store,'readwrite');
        const done=new Promise((r,j)=>{tx.oncomplete=r;tx.onabort=()=>j(tx.error);});
        tx.objectStore(store).put(entry);await done;
      }finally{db.close();}
    }
    await seed('chameleonjp-lab-play-start-fallback-v1','receipts',{id:'batch-used',used:true},'id');
    await seed('chameleonjp-lab-play-start-batch-v2','buckets',{key:'fixture-pending',total:1,ack:0},'key');
  });
  await flaky.close();
  const markerOnly=await open('denied&later&modern');
  assert.deepEqual(await markerOnly.evaluate(()=>({loads,calls,denied})),{loads:1,calls:[],denied:true});
  await markerOnly.close();
  const stalled=await open('offline');
  const older='93f1e99b-1546-4a6f-8870-001123456792';
  const later='93f1e99b-1546-4a6f-8870-001123456793';
  const prefix='kuma_no_fpsagashi:play-start-handoff:v1:';
  await stalled.evaluate(async ({older,later})=>{
   window.deferId=older;
   handoff.record(older);
   window.clock+=1000;
   handoff.record(later);
   window.offline=false;
   await handoff.flush();
  },{older,later});
  const read=await stalled.evaluate(({older,later,prefix})=>({confirmed,old:JSON.parse(localStorage.getItem(prefix+older))?.startedAt,next:localStorage.getItem(prefix+later)}),{older,later,prefix});
  assert.deepEqual(read,{confirmed:[{slug:'kuma_no_fpsagashi',options:{id:later,mode:'default',startedAt:begin+1000}}],old:begin,next:null});
  await stalled.close();
  const a=await open('offline');
  const tab=await open('offline');
  const held='93f1e99b-1546-4a6f-8870-001123456794';
  await a.evaluate(held=>{
   window.heldId=held;handoff.record(held);
   window.offline=false;void handoff.flush();
  },held);
  await a.waitForFunction(()=>typeof window.finishAck==='function');
  await tab.evaluate(({prefix,held,begin})=>{
   localStorage.setItem(prefix+held,JSON.stringify({startedAt:begin,legacyAttempted:true}));
  },{prefix,held,begin});
  // The other tab's write must be visible to the tab processing the ACK.
  // WebKit may apply a cross-process storage update on a later event-loop turn.
  await a.waitForFunction(({prefix,held,begin})=>{
   const raw=localStorage.getItem(prefix+held);
   return raw===JSON.stringify({startedAt:begin,legacyAttempted:true});
  },{prefix,held,begin},{polling:50,timeout:5000});
  await a.evaluate(async()=>{finishAck(true);await handoff.flush();});
  const changed=await tab.evaluate(({prefix,held})=>JSON.parse(localStorage.getItem(prefix+held)),{prefix,held});
  assert.deepEqual(changed,{startedAt:begin,legacyAttempted:true});
  await a.close();await tab.close();
  for(const side of ['local','backup']){
   const id=side==='local'?'f7be0377-8ef0-4ef0-af00-cd5556cfce72':'7d06d34f-6efc-401e-83e2-453a8efc72f1';
   const tab=await open('offline&denied&blockFactory');
   await tab.evaluate(async id=>{handoff.record(id);await handoff.flush();},id);
   await tab.waitForFunction(()=>storageRetryCallbacks.length===1);
   await tab.evaluate(async side=>{
    if(side==='local')window.denied=false;
    else window.blockFactory=false;
    window.clock+=30000;
    const retry=storageRetryCallbacks.shift();
    await retry.fn();
   },side);
   if(side==='backup'){
    // The timer is fire-and-forget; observe the transaction rather than
    // closing mid-write or calling flush yourself to make the test pass.
    await tab.waitForFunction(async ({id,dbName})=>{
     const req=indexedDB.open(dbName);
     const db=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
     try {
      const read=db.transaction('receipts').objectStore('receipts').get(id);
      return await new Promise((resolve,reject)=>{read.onsuccess=()=>resolve(typeof read.result==='string');read.onerror=()=>reject(read.error);});
     }finally{db.close();}
    },{id,dbName},{polling:50,timeout:5000});
   }
   assert.equal(await tab.evaluate(()=>loads),0);
   await tab.close();
   const reopened=await open('offline');
   const row=await reopened.evaluate(async ({id,side,dbName})=>{
    if(side==='local')return JSON.parse(localStorage.getItem('kuma_no_fpsagashi:play-start-handoff:v1:'+id));
    const req=indexedDB.open(dbName);
    const db=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
    try {
     const read=db.transaction('receipts').objectStore('receipts').get(id);
     const raw=await new Promise((resolve,reject)=>{read.onsuccess=()=>resolve(read.result);read.onerror=()=>reject(read.error);});
     return raw ? JSON.parse(raw) : null;
    }finally{db.close();}
   },{id,side,dbName});
   assert.deepEqual(row,{startedAt:begin,legacyAttempted:false},'only '+side+' becomes writable, original identity and day survive close');
   assert.equal(await reopened.evaluate(()=>loads),0);
   await reopened.close();
  }
  const collision=await open('offline&denied&blockFactory');
  const collisionId='db513833-ae0f-4fcc-a037-a67aec55658d';
  await collision.evaluate(async id=>{handoff.record(id);await handoff.flush();},collisionId);
  await collision.waitForFunction(()=>storageRetryCallbacks.length===1);
  const left=await collision.evaluate(({id,begin})=>{
   window.denied=false;window.clock+=30000;
   const key='kuma_no_fpsagashi:play-start-handoff:v1:'+id;
   const older={startedAt:begin-60_000,legacyAttempted:true};
   localStorage.setItem(key,JSON.stringify(older));
   storageRetryCallbacks.shift().fn();
   return {raw:JSON.parse(localStorage.getItem(key)),loads};
  },{id:collisionId,begin});
  assert.deepEqual(left,{raw:{startedAt:begin-60_000,legacyAttempted:true},loads:0});
  const vanished=await collision.evaluate(id=>{
    const key='kuma_no_fpsagashi:play-start-handoff:v1:'+id;
    localStorage.removeItem(key);
    window.dispatchEvent(new Event('pagehide'));
    return localStorage.getItem(key);
  },collisionId);
  assert.equal(vanished,null);
  await collision.close();
  assert.deepEqual(unexpected,[]);
  console.log('PASS '+(engine===webkit?'WebKit':'Chromium')+': original play receipt survives offline/denied tab close, sends once after durable handoff is possible, no external traffic.');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
