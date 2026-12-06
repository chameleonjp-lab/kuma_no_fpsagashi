import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const playId='97c09a0e-68f1-4b9b-b143-1cb002412dd5';
const handoffKey="kuma_no_fpsagashi:play-start-handoff:v1:"+playId;
function setup(){
 let started=0;
 const nodes=new Map(), stored=new Map(), G={screen:'home'};
 function node(){
  const classes=new Set();
  return {value:'',textContent:'',events:{},addEventListener(k,f){this.events[k]=f},
   click(){this.events.click?.({})},setAttribute(){},removeAttribute(){},focus(){},
   classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)}};
 }
 const document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)}};
 const localStorage={get length(){return stored.size},key:i=>[...stored.keys()][i]??null,
  getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)};
 const window=Object.assign(new EventTarget(),{
  location:{origin:'https://chameleonjp-lab.github.io',pathname:'/kuma_no_fpsagashi/'},
  localStorage,navigator:{onLine:false},setTimeout,clearTimeout
 });
 const ctx={T:{text:v=>String(v??'')},document,window,G,Game:{newRun(){started++;G.run={receipt:{id:playId},over:false}}},
  CONFIG:{STORAGE_NAME_KEY:'name'},localStorage,showScreen(name){G.screen=name},
  openModal(id){document.getElementById(id).classList.add('open')},
  closeModal(id){document.getElementById(id).classList.remove('open')},doShare(){}};
 const a=html.indexOf('  // ゲーム開始ボタン');const b=html.indexOf('  // ホームへ',a);
 vm.runInNewContext(html.slice(a,b),ctx);
 return {...ctx,nodes,started:()=>started};
}
test('name field is on the home screen with public disclosure',()=>{const home=html.slice(html.indexOf('<section id="screenHome"'),html.indexOf('</section>',html.indexOf('<section id="screenHome"')));assert.match(home,/id="nameInput"/);assert.match(home,/空欄でも遊べます/);});
test('empty and whitespace start real play without synthetic names',()=>{for(const name of ['', '  ']){const s=setup();s.document.getElementById('nameInput').value=name;s.document.getElementById('btnStart').click();assert.equal(s.started(),1);assert.equal(s.G.playerName,'');}});
test('valid name is captured and game starts from home',()=>{const s=setup();s.document.getElementById('nameInput').value=' 熊 ';s.document.getElementById('btnStart').click();assert.equal(s.G.playerName,'熊');assert.equal(s.started(),1);});
test('IME Enter including Safari keyCode229 never starts game',()=>{for(const e of [{key:'Enter',isComposing:true},{key:'Enter',keyCode:229}]){const s=setup();s.document.getElementById('nameInput').value='熊';s.document.getElementById('nameInput').events.keydown(e);assert.equal(s.started(),0);}});
test('returning home refreshes saved-result links rather than using boot-only closures',()=>{
 let refreshed=0;const nodes=new Map();const document={querySelectorAll:()=>[],getElementById:id=>({classList:{add(){}}})};
 const a=html.indexOf('  function showScreen(name)');const b=html.indexOf('\n  /**',a);const ctx={T:{text:v=>String(v??'')},document,G:{},renderSavedResults(){refreshed++},requestAnimationFrame(){},Render:{}};
 vm.runInNewContext(html.slice(a,b)+';showScreen("home");showScreen("home");',ctx);assert.equal(refreshed,2);
});
test('only successful gameplay persists the same UUID once, even offline',()=>{
 const s=setup(),get=id=>s.document.getElementById(id);
 get('btnRule').click();get('btnStart').click();assert.equal(s.started(),0);
 assert.equal(s.localStorage.getItem(handoffKey),null);
 get('btnRuleClose').click();get('btnStart').click();
 const stored=s.localStorage.getItem(handoffKey);
 assert.ok(stored);
 assert.equal(JSON.parse(stored).legacyAttempted,false);
 assert.ok(Number.isSafeInteger(JSON.parse(stored).startedAt));
 get('btnStart').click();
 assert.equal(s.started(),1);
 assert.equal(s.localStorage.getItem(handoffKey),stored);
});
