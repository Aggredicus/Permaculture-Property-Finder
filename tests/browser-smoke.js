'use strict';
const result=document.getElementById('result'),frame=document.getElementById('app');
function assert(ok,label){if(!ok)throw Error(label)}
frame.addEventListener('load',async()=>{
 try{
 const w=frame.contentWindow,d=frame.contentDocument;
 assert(d.querySelectorAll('#cards .property').length===28,'28 rendered cards');
 assert(d.querySelectorAll('[data-pdf]').length===28,'PDF action on every card');
 assert(d.querySelectorAll('[data-map]:not([disabled])').length>=28,'All map actions enabled');
 assert(!d.getElementById('advanced-filters').open,'Advanced filters collapsed');
 const query=d.getElementById('query');query.value='Grand Junction';query.dispatchEvent(new w.Event('input',{bubbles:true}));
 assert(d.querySelectorAll('#cards .property').length===1,'Keyword filter');
 query.value='';query.dispatchEvent(new w.Event('input',{bubbles:true}));
 const p=d.querySelector('#cards .property');assert(p.querySelector('a[href^="https://www.google.com/maps/"]'),'Google Maps link');
 let blob=null;const original=w.URL.createObjectURL;w.URL.createObjectURL=v=>{blob=v;return original.call(w.URL,v)};
 // Suppress actual download in test while retaining generation.
 w.HTMLAnchorElement.prototype.click=function(){};
 p.querySelector('[data-pdf]').click();assert(blob&&blob.type==='application/pdf','PDF blob emitted');
 const reader=new w.FileReader();const txt=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsText(blob)});assert(txt.startsWith('%PDF-1.4')&&txt.includes('/Count 1'),'one page PDF');
 const save=p.querySelector('[data-save]');save.click();assert(d.querySelector('#cards [data-save]').getAttribute('aria-pressed')==='true','Save toggle');
 d.querySelector('#cards [data-save]').click();
 result.textContent='ATLAS_BROWSER_PASS';
 }catch(e){result.textContent='ATLAS_BROWSER_FAIL: '+e.message}
},{once:true});
