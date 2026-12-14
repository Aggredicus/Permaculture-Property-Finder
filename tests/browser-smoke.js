'use strict';
const result=document.getElementById('result'),frame=document.getElementById('app');
function assert(ok,label){if(!ok)throw Error(label)}
frame.addEventListener('load',async()=>{
 try{
 const w=frame.contentWindow,d=frame.contentDocument;
 const total=JSON.parse(d.getElementById('property-data').textContent).length;
 assert(d.querySelectorAll('#cards .property').length===total,'all rendered cards');
 assert(d.querySelectorAll('[data-pdf]').length===total,'PDF action on every card');
 for(const card of d.querySelectorAll('#cards .property')){
  const map=card.querySelector('[data-map]'),pdf=card.querySelector('[data-pdf]');
  assert(map.nextElementSibling===pdf,'PDF directly beside map');
  assert(map.dataset.map===pdf.dataset.pdf,'PDF targets same property');
 }
 assert(d.querySelectorAll('[data-map]:not([disabled])').length>=total,'All map actions enabled');
 assert(!d.getElementById('advanced-filters').open,'Advanced filters collapsed');
 const choosePreset=k=>{const el=d.getElementById('preset');el.value=k;el.dispatchEvent(new w.Event('change',{bubbles:true}));};
 const countCards=()=>d.querySelectorAll('#cards .property').length;
 const records=JSON.parse(d.getElementById('property-data').textContent);
 const active=records.filter(p=>p.status==='active');
 const setFilter=(id,val)=>{const el=d.getElementById(id);el.value=val;el.dispatchEvent(new w.Event('input',{bubbles:true}));};
 setFilter('parcel-stage','jurisdiction-confirmed');assert(countCards()===records.filter(p=>p.parcel_stage==='jurisdiction-confirmed').length,'Parcel stage filter');d.getElementById('reset').click();
 setFilter('zoning-type','multifamily');assert(countCards()===records.filter(p=>p.zoning_type==='multifamily').length,'Zoning category filter');
 d.getElementById('reset').click();setFilter('multi-compat','yes');assert(countCards()===records.filter(p=>p.multi_dwelling_compatible===true).length,'Strict yes excludes unverified leads');
 d.getElementById('reset').click();setFilter('multi-compat','lead');assert(countCards()===records.filter(p=>p.multi_dwelling_compatible==null&&p.multi_dwelling_lead===true).length,'Separate lead filter');
 d.getElementById('reset').click();setFilter('tiny-compat','unknown');assert(countCards()===records.filter(p=>p.tiny_home_compatible==null).length,'Unknown is not no');
 d.getElementById('reset').click();choosePreset('eco-leads');assert(countCards()===active.filter(p=>p.ecovillage_compatible==null&&p.ecovillage_lead===true).length,'Ecovillage leads preset');
 d.getElementById('reset').click();setFilter('zoning-query','A-1');assert(countCards()===records.filter(p=>[p.zoning_text,p.zoning_type,p.zoning_jurisdiction].join(' ').toLowerCase().includes('a-1')).length,'Raw zoning code search');
 d.getElementById('reset').click();setFilter('sort','multi');const first=d.querySelector('#cards .property');assert(first.querySelector('.compat-row').textContent.includes('Multi: Research lead')||first.querySelector('.compat-row').textContent.includes('Multi: Documented yes'),'Compatibility sort');
 d.getElementById('reset').click();
 choosePreset('starter');assert(countCards()===active.filter(p=>p.acres>=20&&p.price!=null&&p.price<=500000).length,'Starter community without water requirement');
 assert(d.getElementById('water').value==='all','Starter water is optional');
 choosePreset('campus');assert(countCards()===active.filter(p=>p.acres>=80).length,'Large community without water requirement');
 choosePreset('west');assert(countCards()===active.filter(p=>p.area.toLowerCase().includes('west')).length,'West region without water requirement');
 choosePreset('food');assert(countCards()===active.filter(p=>p.site_types?.some(k=>['farm','orchard'].includes(k))).length,'Food production journey');
 choosePreset('nursery');assert(countCards()===active.filter(p=>p.site_types?.includes('nursery')).length,'Nursery journey');
 choosePreset('all');
 const home=d.querySelector('#vision-buttons [data-vision="homestead"]');home.click();
 assert(countCards()===records.filter(p=>p.site_types?.includes('homestead')).length,'Homestead shortcut');
 assert(home.getAttribute('aria-pressed')==='true','Selected shortcut state');
 d.getElementById('reset').click();
 assert(countCards()===records.length,'Reset restores inventory');
 const query=d.getElementById('query');query.value='Grand Junction';query.dispatchEvent(new w.Event('input',{bubbles:true}));
 assert(d.querySelectorAll('#cards .property').length===1,'Keyword filter');
 query.value='';query.dispatchEvent(new w.Event('input',{bubbles:true}));
 const p=d.querySelector('#cards .property');assert(p.querySelector('a[href^="https://www.google.com/maps/"]'),'Google Maps link');
 let blob=null;const original=w.URL.createObjectURL;w.URL.createObjectURL=v=>{blob=v;return original.call(w.URL,v)};
 // Suppress actual download in test while retaining generation.
 let downloadName='';let downloadUrl='';
 w.HTMLAnchorElement.prototype.click=function(){downloadName=this.download;downloadUrl=this.href;};
 p.querySelector('[data-pdf]').click();assert(blob&&blob.type==='application/pdf','PDF blob emitted');
 assert(downloadName==='property-brief-'+p.id.slice(2)+'.pdf','Property-specific download filename');
 assert(downloadUrl.startsWith('blob:'),'Direct browser download, no external service');
 assert(p.querySelector('[data-pdf]').textContent.includes('PDF requested'),'Local download feedback');
 const reader=new w.FileReader();const txt=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsText(blob)});assert(txt.startsWith('%PDF-1.4')&&txt.includes('/Count 1'),'one page PDF');
 const second=d.querySelectorAll('#cards .property')[1];second.querySelector('[data-pdf]').click();
 assert(downloadName==='property-brief-'+second.id.slice(2)+'.pdf','Second property downloads its own PDF');
 const readPDF=async b=>await b.text();
 d.getElementById('export-inventory-pdf').click();
 assert(downloadName==='property-finder-all-'+total+'-properties.pdf','All inventory download filename');
 assert((await readPDF(blob)).includes('/Count '+total),'All inventory PDF page count');
 query.value='Grand Junction';query.dispatchEvent(new w.Event('input',{bubbles:true}));
 const scope=d.getElementById('pdf-scope');scope.value='filtered';scope.dispatchEvent(new w.Event('change',{bubbles:true}));
 d.getElementById('export-inventory-pdf').click();
 assert(downloadName==='property-finder-filtered-1-properties.pdf','Filtered inventory download filename');
 assert((await readPDF(blob)).includes('/Count 1'),'Filtered inventory PDF page count');
 query.value='zzzzzz-nonexistent';query.dispatchEvent(new w.Event('input',{bubbles:true}));
 assert(d.getElementById('export-inventory-pdf').disabled,'Empty filtered export disabled');
 d.querySelector('[data-reset-search]').click();assert(countCards()===records.length,'Empty results recovery');
 const save=d.querySelector('#cards .property [data-save]');save.click();assert(d.querySelector('#cards [data-save]').getAttribute('aria-pressed')==='true','Save toggle');
 d.getElementById('quick-saved').click();assert(countCards()===1,'One-tap saved view');
 d.getElementById('quick-saved').click();assert(countCards()===records.length,'Return from saved view');
 d.querySelector('#cards [data-save]').click();
 result.textContent='ATLAS_BROWSER_PASS';
 }catch(e){result.textContent='ATLAS_BROWSER_FAIL: '+e.message}
},{once:true});
