
'use strict';
const properties=JSON.parse(document.getElementById('property-data').textContent);
const regions=[['Grand / Flat','Lowell & eastern Kent County','Close to Grand Rapids; look outside urban limits and evaluate floodplain and Natural Rivers restrictions.'],['Grand / Looking Glass','Portland & Ionia County','Agricultural landscapes near a river junction; distinguish private land from public riverfront.'],['Grand / Thornapple','Ada & southeast Kent County','Convenient to Grand Rapids; expect competition and developed floodplain corridors.'],['North Branch / East Branch Pine','Tustin & Osceola County','Branch confluence; treat as a branch-based alternative unless independent river identities are verified.'],['Middle / Little South Branch Pere Marquette','Lake County near the Forks','Large wooded tracts and protected river corridor; check setbacks early.'],['Sturgeon / Rock','Covington & Baraga County','Historical exact-match evidence; search adjoining holdings and owner willingness.'],['West Branch Ontonagon / Gleason Creek','Ewen & Ontonagon County','Named river-and-creek alternative; evaluate winter access and usable slopes.']];
const checklist=['Survey / parcel IDs: confirm boundaries, advertised resources and legal access to any water features.','Flow: confirm perennial status, ordinary high water marks and seasonal behavior.','Title: legal road access, easements, deed restrictions, mineral rights and conservation agreements.','Township: written zoning guidance for clustered homes, PUD, agriculture, common buildings and mixed uses.','Floods & wetlands: screen FEMA, EGLE and local history; professional delineation / survey where needed.','Upland: map contiguous usable acreage, slope, soils, buffers and access in every season.','Water & wastewater: verify well yield, water quality, septic suitability and community system approvals.','Utilities & safety: grid / solar feasibility, fire access, emergency services, winter roads and broadband.','Environmental: prior uses, contamination, protected habitat and Natural Rivers restrictions.','Economics: purchase, closing, infrastructure, permitting, reserve and long-term maintenance costs.'];
const $=id=>document.getElementById(id), money=n=>n==null||!Number.isFinite(n)?'Unknown':'$'+Math.round(n).toLocaleString('en-US'), statusLabel={active:'Advertised for sale',pending:'Pending / backup',history:'Off-market precedent',unknown:'Status unverified',sold:'Sold',withdrawn:'Withdrawn'}, waterLabel={strict:'Two named rivers',rivercreek:'River + creek',creeks:'Two creeks',fallback:'Other water configuration'};
let storageOK=true;function load(key,def){try{return JSON.parse(localStorage.getItem('twowaters.'+key))??def}catch(e){storageOK=false;return def}}function store(key,val){try{localStorage.setItem('twowaters.'+key,JSON.stringify(val))}catch(e){storageOK=false;} $('storage').textContent=storageOK?'Saved locally in this browser.':'Browser storage unavailable; export your shortlist before closing.';}
function safeArray(v){return Array.isArray(v)?v:[]}
let saved=new Set(safeArray(load('saved',[]))), done=new Set(safeArray(load('checks',[])));let notes=load('notes','');if(typeof notes!=='string')notes=''; const mapUrl=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(plain(p.name)+' '+plain(p.town)+' Michigan'); const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
// Keep model settings in the same filter record as map, budget and shortlist criteria.
const cmKeys = Object.keys(Community.defaults);
const cmFields = values => Object.fromEntries(cmKeys.map(k=>['cm-'+k,values[k]]));
const cmValues = f => Object.fromEntries(cmKeys.map(k=>[k,f['cm-'+k]]));
const visits = new Map(safeArray(load('visit-v1',[])).filter(v=>Array.isArray(v) && v.length===2 && typeof v[0]==='string' && v[1] && typeof v[1]==='object'));
const reports = new Map();
let modelSettings;

for(const [k,m] of Object.entries(Community.models)) $('cm-model').add(new Option(m.name,k));
for(let i=1;i<=50;i++) $('cm-homes').add(new Option(i,i));
for(const group of ['Earth Care','People Care','Fair Share']){
 const column=document.createElement('div'),heading=document.createElement('h4');
 heading.textContent=group;
 column.append(heading);
 for(const item of Community.criteria.filter(c=>c.group===group)){
  const label=document.createElement('label'),select=document.createElement('select');
  label.textContent=item.label;
  select.id='cm-'+item.id;
  for(const [k,title] of Object.entries(Community.priorities)) select.add(new Option(title,k));
  label.append(select);
  column.append(label);
 }
 $('cm-groups').append(column);
}
function setModel(key){
 const f=Community.profile(key);
 for(const k of cmKeys) $('cm-'+k).value=f[k];
 if(key!=='off') $('sort').value='rank';
}
setModel('off');
$('cm-model').addEventListener('input',()=>setModel($('cm-model').value));
$('cm-start').onclick=()=>{
 setModel(reports.size?'off':'village');
 $('preset').value='custom';
 render();
};
function updateModel(){
 reports.clear();
 const f=modelSettings=cmValues(current());
 const on=f.model!=='off';
 $('cm-controls').hidden=$('cm-column').hidden=$('cm-edit').hidden=!on;
 $('cm-start').textContent=on?'Turn off model':'Explore village sites';
 $('sort').querySelector('[value="rank"]').textContent=on?'Community priorities':'Research priority';
 $('cm-intro').textContent=on?'Community order puts conflicts last, then prioritizes advertised sites, fewer unknowns, more essential and preferred signals, and lower shares.':'Compare land for shared homes, food production and learning.';
 if(on) for(const p of properties) reports.set(p.id,Community.evaluate(p,f,visits.get(p.id)));
}
function modelSummary(list){
 if(!reports.size) return;
 const results=list.map(p=>reports.get(p.id));
 const blocked=results.filter(r=>r.conflicts.length).length;
 const missing=results.filter(r=>Community.matches(r,'review')).length;
 $('cm-summary').textContent=list.length+' shown · '+blocked+' with conflicts · '+missing+' others missing essential signals. All need verification.';
}
function modelLine(r){
 const price=r.share===null?'Share unknown':money(r.share)+'/household';
 return price+' · '+(r.rows.length?r.signals.length+'/'+r.rows.length+' signals':'No features selected')+' · '+(r.conflicts.length?r.conflicts.join(', '):r.unknown.length+' checks');
}
function evidenceText(c){
 if(c.note==='issue') return 'Visit concern';
 if(c.note==='seen') return 'Seen on visit';
 return c.hits.length?'Inventory · '+c.hits.map(k=>featureLabels[k]||visionLabels[k]).join(', '):'Unknown';
}
function modelCard(p){
 const r=reports.get(p.id);
 if(!r) return '';
 const field=c=>'<label>'+c.label+'<select data-visit="'+p.id+'" data-field="'+c.id+'">'+
   [['','Unknown'],['seen','Seen on visit'],['issue','Visit concern']].map(([key,label])=>
    '<option value="'+key+'" '+(c.note===key?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 const groups=['Earth Care','People Care','Fair Share'];
 const counts=groups.map(group=>{
  const items=r.rows.filter(c=>c.group===group);
  return items.length?'<span>'+group+' '+items.filter(c=>c.signal).length+'/'+items.length+'</span>':'';
 }).join('');
 const byGroup=groups.map(group=>{
  const items=r.rows.filter(c=>c.group===group);
  if(!items.length) return '';
  return '<strong>'+group+'</strong><ul>'+items.map(c=>'<li>'+c.label+' ('+Community.priorities[modelSettings[c.id]]+') · '+evidenceText(c)+'</li>').join('')+'</ul>';
 }).join('');
 const visit=r.rows.filter(c=>!c.tags.length);
 return '<div class="cm-sheet '+r.state+'"><strong>'+modelLine(r)+'</strong>'+
  '<div class="cm-ethics">'+counts+'</div><div class="cm-alert">'+(r.unknown.length?'Verify · '+r.unknown.join(' · '):'Confirm all requirements on site')+'</div>'+
  '<details><summary>Evidence &amp; visit questions</summary>'+
  '<p>'+r.homes+(r.homes===1?' household · ':' households · ')+(p.acres/r.homes).toFixed(2)+' gross acres each. Signals reflect tags and your observations. Verify all uses and capacities.</p>'+
  byGroup+'<p>Jurisdiction lead · '+(p.zoning_jurisdiction||'Unknown')+'</p><p>'+(p.parcel_findings||p.zoning_note||'Confirm parcel and applicable district.')+'</p>'+
  '<div class="cm-links">'+link(p.url,'Listing')+(p.parcel_lookup_url?link(p.parcel_lookup_url,'Parcel lookup'):'')+(p.parcel_rule_url?link(p.parcel_rule_url,'Local rules'):'')+'</div>'+
  (visit.length?'<h4>Visit observations</h4><p>Shared across this listing’s scenarios in this browser. Included in results CSV. '+(storageOK?'':'Storage unavailable. Changes last until reload.')+'</p>'+visit.map(field).join(''):'')+
  '<h4>Before committing</h4><ul>'+r.questions.map(q=>'<li>'+q+'</li>').join('')+'</ul></details></div>';
}
$('cards').addEventListener('change',event=>{
 const el=event.target.closest('[data-visit]');
 if(!el) return;
 const {visit:id,field}=el.dataset;
 visits.set(id,{...visits.get(id),[field]:el.value});
 store('visit-v1',[...visits]);
 const offset=el.getBoundingClientRect().top;
 render();
 const card=$('p-'+id);
 if(!card){
  $('cm-summary').textContent+=' The observation moved this site outside your filter. Choose Show all to review it.';
  $('cm-screen').focus();
  return;
 }
 card.querySelector('.cm-sheet details').open=true;
 const next=card.querySelector('[data-field="'+field+'"]');
 next.focus({preventScroll:true});
 window.scrollBy({top:next.getBoundingClientRect().top-offset,behavior:'instant'});
});
function modelCSV(p){
 const r=reports.get(p.id);
 return r?[Community.models[modelSettings.model].name,r.homes,modelSettings.gross,modelSettings.share,
  r.share===null?'Unknown':r.share.toFixed(2),r.conflicts.join(' | ')||'None identified',r.unknown.join(' | '),
  r.rows.map(c=>c.label+' ('+Community.priorities[modelSettings[c.id]]+') '+evidenceText(c)).join(' | '),
  r.questions.join(' | ')]:[];
}

const defaults={...cmFields(Community.defaults),query:'',water:'all',status:'all',budget:'',acres:'',sort:'rank',area:'all',county:'all',maxacres:'',minprice:'',ppa:'',onlysaved:false,vision:'all',feature:'all',flow:'all','evidence-filter':'all','zoning-type':'all','zoning-query':'','eco-compat':'all','tiny-compat':'all','multi-compat':'all','parcel-stage':'all'};
const presets={all:{},flowing:{budget:'999999.99',status:'active',flow:'flowing',sort:'price'},homestead:{vision:'homestead',status:'active'},food:{vision:'food',status:'active'},woodland:{vision:'woodland',status:'active'},habitat:{vision:'habitat',status:'active'},farm:{vision:'farm',status:'active'},orchard:{vision:'orchard',status:'active'},livestock:{vision:'livestock',status:'active'},nursery:{vision:'nursery',status:'active'},energy:{vision:'energy',status:'active'},restoration:{vision:'restoration',status:'active'},small:{acres:'5',maxacres:'25',budget:'350000',status:'active',sort:'price'},alternatives:{flow:'alternatives',budget:'999999.99'},starter:{acres:'20',budget:'500000',status:'active',sort:'price'},campus:{acres:'80',status:'active',sort:'acre'},west:{area:'west',status:'active'},value:{ppa:'5000',sort:'ppa'},available:{status:'active'},historical:{status:'uncertain'},shortlist:{onlysaved:true},'eco-leads':{'eco-compat':'lead',status:'active'},'tiny-leads':{'tiny-compat':'lead',status:'active'},'multi-leads':{'multi-compat':'lead',status:'active'},'eco-yes':{'eco-compat':'yes'},'tiny-yes':{'tiny-compat':'yes'},'multi-yes':{'multi-compat':'yes'}};
const keys=Object.keys(defaults), current=()=>Object.fromEntries(keys.map(k=>[k,k==='onlysaved'?$(k).checked:$(k).value]));
for(const k of ['area','county']){if(k==='area')$('area').add(new Option('West Michigan (all west regions)','west'));for(const v of [...new Set(properties.map(p=>p[k]))].sort())$(k).add(new Option(v,v));}
const visionLabels={food:'Food production',farm:'Productive farm',orchard:'Orchard / perennials',livestock:'Pasture / livestock',nursery:'Nursery / greenhouse',homestead:'Homestead',energy:'Energy-ready',woodland:'Woodland / agroforestry',habitat:'Habitat conservation',restoration:'Restoration opportunity',raw:'Undeveloped land'};
const featureLabels={house:'House / cabin',barn:'Barn / outbuilding',fields:'Existing farm fields',fruit:'Fruit trees / perennial crops',pasture:'Pasture / fencing',well:'Well',septic:'Septic',solar:'Solar equipment',greenhouse:'Greenhouse',retail:'Retail facility',pond:'Pond',irrigation:'Irrigation'};
const flowLabels={river:'River claimed','perennial-claim':'Year-round / spring-fed claim','creek-unknown':'Creek; permanence unknown',seasonal:'Seasonal creek','pond-only':'Pond only documented',undocumented:'Flow not documented'};
const evidenceLabels={listing:'Listing claim',gis:'GIS checked',survey:'Survey checked',unknown:'Not classified'};
const tags=(p,k)=>Array.isArray(p[k])?p[k]:[];
const visionMatch=(p,v)=>v==='all'||(v==='food'?['farm','orchard'].some(k=>tags(p,'site_types').includes(k)):tags(p,'site_types').includes(v));
const flowMatch=(p,v)=>v==='all'||(v==='flowing'?['river','perennial-claim','creek-unknown'].includes(p.flow_class):v==='alternatives'?['seasonal','pond-only','undocumented',undefined].includes(p.flow_class):p.flow_class===v);
for(const [id,labels] of [['vision',visionLabels],['feature',featureLabels]])for(const [k,v] of Object.entries(labels))$(id).add(new Option(v,k));
function makeVisionButtons(){
 const root=$('vision-buttons'),chosen=$('vision').value;
 const items=[['all','All landscapes'],['food','Food production'],['homestead','Homesteads'],['woodland','Agroforestry'],['livestock','Livestock'],['nursery','Nurseries'],['energy','Energy-ready'],['habitat','Conservation'],['restoration','Restoration'],['raw','Raw land'],['orchard','Orchards'],['farm','Farms']];
 if(!root.childElementCount){
  for(const [k,label] of items){const b=document.createElement('button');b.type='button';b.dataset.vision=k;const span=document.createElement('span');span.textContent=label;const count=document.createElement('small');b.append(span,count);b.onclick=()=>{$('vision').value=k;$('preset').value='custom';render()};root.append(b)}
 }
 for(const b of root.querySelectorAll('button')){
  const k=b.dataset.vision;b.setAttribute('aria-pressed',String(chosen===k));b.querySelector('small').textContent=visible({...current(),vision:k}).length;
 }
}
function summary(){const root=$('filter-summary');root.replaceChildren();const f=current();for(const k of keys){if(f[k]===defaults[k]||k==='sort'||k.startsWith('cm-'))continue;const b=document.createElement('button');b.className='secondary';b.type='button';const el=$(k);const label=el.closest('label')?.childNodes[0]?.textContent?.trim()||k;const value=k==='onlysaved'?'yes':el.tagName==='SELECT'?el.selectedOptions[0]?.textContent:f[k];b.textContent=label+': '+value+' ×';b.onclick=()=>{if(k==='onlysaved')el.checked=false;else el.value=defaults[k];$('preset').value='custom';render()};root.append(b)}if(reports.size){const label=document.createElement('strong');label.textContent=Community.models[modelSettings.model].name+' · '+modelSettings.homes+(modelSettings.homes==='1'?' household':' households');root.append(label)}if(!root.childNodes.length){const s=document.createElement('span');s.className='muted';s.textContent='All properties · choose a project or refine your search';root.append(s)}makeVisionButtons()}
function propertyTags(p){return '<div class="tag-row">'+tags(p,'site_types').map(v=>visionLabels[v]?' <span class="tag">'+visionLabels[v]+'</span>':'').join('')+'<span class="tag '+(flowMatch(p,'alternatives')?'tag-alt':'')+'">'+(flowLabels[p.flow_class]||'Water evidence not classified')+'</span></div>'}
function setView(compact){$('cards').classList.toggle('compact-results',compact);$('view-cards').setAttribute('aria-pressed',String(!compact));$('view-compact').setAttribute('aria-pressed',String(compact));$('view-cards').classList.toggle('secondary',compact);$('view-compact').classList.toggle('secondary',!compact);store('compact',compact)}
$('view-cards').onclick=()=>setView(false);$('view-compact').onclick=()=>setView(true);setView(load('compact',false)===true);
function normalize(f){let out={...defaults};if(!f||typeof f!=='object')return out;for(const k of keys){if(k==='onlysaved'){out[k]=f[k]===true;continue}if(typeof f[k]!=='string')continue;if(['budget','acres','maxacres','minprice','ppa','cm-gross','cm-share'].includes(k)){if(f[k]===''||Number.isFinite(Number(f[k]))&&Number(f[k])>=0)out[k]=f[k]}else if($(k).tagName==='SELECT'){if([...$(k).options].some(o=>o.value===f[k]))out[k]=f[k]}else out[k]=f[k].slice(0,200)}return out;}
function apply(f){f=normalize(f);for(const k of keys){if(k==='onlysaved')$(k).checked=f[k];else $(k).value=f[k]}render()}
function readFilters(v){if(!Array.isArray(v))return [];return v.filter(f=>f&&typeof f.name==='string'&&f.name.trim()&&f.criteria&&typeof f.criteria==='object').slice(0,100).map(f=>({name:f.name.trim().slice(0,80),criteria:normalize(f.criteria)}))}
let filters=readFilters(load('filters',[]));
function updateFilters(){const el=$('saved-filter');el.replaceChildren(new Option('Choose a saved filter',''));filters.forEach((f,i)=>el.add(new Option(f.name,String(i))))}
function message(s){$('filter-message').textContent=s}
function persistFilters(){store('filters',filters);updateFilters();message(storageOK?'Filters saved in this browser.':'Browser storage unavailable; export your filters.')}
$('preset').onchange=()=>{const k=$('preset').value;if(k!=='custom')apply({...presets[k],...cmFields(modelSettings)});};
$('save-filter').onclick=()=>{let name=$('filter-name').value.trim();if(!name){message('Enter a filter name.');return}const i=filters.findIndex(f=>f.name.toLowerCase()===name.toLowerCase());if(i>=0&&!confirm('Replace the existing filter?'))return;if(i<0&&filters.length>=100){message('Maximum 100 saved filters.');return}const item={name,criteria:current()};if(i<0)filters.push(item);else filters[i]=item;persistFilters();$('saved-filter').value=String(i<0?filters.length-1:i)};
$('apply-filter').onclick=()=>{let i=$('saved-filter').value;if(i==='')return;$('preset').value='custom';apply(filters[Number(i)].criteria);message('Loaded '+filters[Number(i)].name)};
$('delete-filter').onclick=()=>{let i=$('saved-filter').value;if(i!==''&&confirm('Delete this saved filter?')){filters.splice(Number(i),1);persistFilters()}};
$('export-filters').onclick=()=>{let u=URL.createObjectURL(new Blob([JSON.stringify({version:1,filters},null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='property-finder-filters.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('import-filters').onchange=async e=>{try{let file=e.target.files[0];if(!file)return;if(file.size>1000000)throw Error('File too large');let v=JSON.parse(await file.text());if(v.version!==1||!Array.isArray(v.filters))throw Error('Invalid filter file');let incoming=readFilters(v.filters);if(!incoming.length)throw Error('No valid filters');if(!confirm('Replace saved filters with '+incoming.length+' imported filters?'))return;filters=incoming;persistFilters()}catch(err){message('Import failed: '+err.message)}finally{e.target.value=''}};
updateFilters();
const zoningLabels={'agricultural':'Agricultural','agricultural-residential':'Agricultural / residential','residential':'Residential','rural-residential':'Rural residential','multifamily':'Multifamily','commercial':'Commercial','mixed-use':'Mixed use','industrial':'Industrial','recreational':'Recreation','conservation':'Conservation','unzoned-reported':'Unzoned (reported)','district-code':'District code (unresolved)','other':'Other','unknown':'Unknown'};
const zoningEvidenceLabels={'listing':'Listing-reported','not-disclosed':'Not disclosed','inaccessible':'Source inaccessible','conflict':'Conflicting evidence','official-parcel':'Official parcel evidence'};
const compatKeys={'eco':'ecovillage','tiny':'tiny_home','multi':'multi_dwelling'};
function compatibility(p,k){const base=compatKeys[k];return p[base+'_compatible']===true?'yes':p[base+'_compatible']===false?'no':p[base+'_lead']===true?'lead':'unknown'}
function compatibleFilter(p,k,value){return value==='all'||(value==='unknown'?p[compatKeys[k]+'_compatible']==null:compatibility(p,k)===value)}
const compatLabel={yes:'Documented yes',no:'Documented no',lead:'Research lead',unknown:'Unknown'};
function legalRank(p,k){return ({yes:0,lead:1,unknown:2,no:3})[compatibility(p,k)]}
function zoningCard(p){return '<div class="zoning-card"><strong>'+ (zoningLabels[p.zoning_type]||'Unknown')+' · '+(zoningEvidenceLabels[p.zoning_evidence]||'Not researched')+'</strong><div class="compat-row">'+[['eco','Eco'],['tiny','Tiny'],['multi','Multi']].map(([k,label])=>'<span class="compat-tag '+compatibility(p,k)+'">'+label+': '+compatLabel[compatibility(p,k)]+'</span>').join('')+'</div></div>'}
const parcelStages={'not-started':'Not started','legal-description':'Description / ID unresolved','id-reported':'Parcel ID reported','jurisdiction-confirmed':'Jurisdiction confirmed','official-parcel-match':'Official parcel matched','district-confirmed':'District confirmed'};
function parcelDetail(p){return '<div class="legal-detail"><strong>Parcel research:</strong> '+(parcelStages[p.parcel_stage]||'Not started')+'<p>Parcel ID: '+(p.parcel_ids||'Not established')+'</p><p>'+(p.parcel_findings||'Match official parcel and current district.')+'</p>'+(p.parcel_id_source?link(p.parcel_id_source,'Parcel ID evidence'):'')+(p.parcel_lookup_url?link(p.parcel_lookup_url,'County parcel lookup'):'')+(p.parcel_rule_url?link(p.parcel_rule_url,'Local rules / map'):'')+'</div>'}
function legalDetails(p){return '<div class="legal-detail"><strong>Zoning and housing:</strong> '+(p.zoning_text||'Not established')+'<p>'+(p.zoning_jurisdiction||'Governing jurisdiction not established')+' · '+(p.zoning_checked_at?'Screened '+p.zoning_checked_at.slice(0,10)+' UTC':'Not yet screened')+'</p><p>'+(p.zoning_note||'Confirm official parcel zoning and permitted uses.')+'</p>'+(p.zoning_source?link(p.zoning_source,'Zoning evidence'):'')+(p.zoning_authority_url?link(p.zoning_authority_url,'Authority / parcel lookup'):'')+(p.zoning_secondary_url?link(p.zoning_secondary_url,'Additional context'):'')+'</div>'}
function visible(f=current()){const words=f.query.trim().toLowerCase().split(/\s+/).filter(Boolean);const out=properties.filter(p=>(!reports.size||Community.matches(reports.get(p.id),modelSettings.screen))&&(!words.length||words.every(word=>[p.name,p.town,p.county,p.water,p.area,p.assets,p.evidence,...tags(p,'site_types').map(k=>visionLabels[k]),...tags(p,'features').map(k=>featureLabels[k]),p.zoning_type,p.zoning_text,p.zoning_jurisdiction,p.parcel_ids].map(plain).join(' ').toLowerCase().includes(word)))&&(f.water==='all'||(f.water==='dual'?p.type!=='fallback':p.type===f.water))&&(f.status==='all'||(f.status==='uncertain'?['history','unknown','sold','withdrawn'].includes(p.status):p.status===f.status))&&(f.area==='all'||(f.area==='west'?p.area.toLowerCase().includes('west'):p.area===f.area))&&(f.county==='all'||p.county===f.county)&&(!f.budget||p.price!=null&&p.price<=Number(f.budget))&&(!f.minprice||p.price!=null&&p.price>=Number(f.minprice))&&(!f.acres||p.acres>=Number(f.acres))&&(!f.maxacres||p.acres<=Number(f.maxacres))&&(!f.ppa||p.price!=null&&p.price/p.acres<=Number(f.ppa))&&(!f.onlysaved||saved.has(p.id))&&visionMatch(p,f.vision)&&(f.feature==='all'||tags(p,'features').includes(f.feature))&&flowMatch(p,f.flow)&&(f['zoning-type']==='all'||(p.zoning_type||'unknown')===f['zoning-type'])&&(!f['zoning-query']||[p.zoning_text,p.zoning_type,p.zoning_jurisdiction].map(plain).join(' ').toLowerCase().includes(f['zoning-query'].trim().toLowerCase()))&&compatibleFilter(p,'eco',f['eco-compat'])&&compatibleFilter(p,'tiny',f['tiny-compat'])&&compatibleFilter(p,'multi',f['multi-compat'])&&(f['parcel-stage']==='all'||(p.parcel_stage||'not-started')===f['parcel-stage'])&&(f['evidence-filter']==='all'||(p.evidence_level||'unknown')===f['evidence-filter']));if(reports.size&&f.sort==='rank')return out.sort((a,b)=>Community.compare(reports.get(a.id),reports.get(b.id)));return out.sort((a,b)=>f.sort==='zoning'?((a.zoning_type==='unknown')-(b.zoning_type==='unknown')||(zoningLabels[a.zoning_type]||'Unknown').localeCompare(zoningLabels[b.zoning_type]||'Unknown')):Object.hasOwn(compatKeys,f.sort)?legalRank(a,f.sort)-legalRank(b,f.sort):f.sort==='price'?(a.price??Infinity)-(b.price??Infinity):f.sort==='acre'?b.acres-a.acres:f.sort==='ppa'?(a.price??Infinity)/a.acres-(b.price??Infinity)/b.acres:properties.indexOf(a)-properties.indexOf(b))}
const shortStatus={active:'Advertised',pending:'Pending',history:'Historical',unknown:'Unverified',sold:'Sold',withdrawn:'Withdrawn'};
function render(){
 updateModel();
 const list=visible();modelSummary(list);summary();$('count').textContent=list.length+' / '+properties.length+' properties';$('saved-count').textContent='('+saved.size+')';$('quick-saved').setAttribute('aria-pressed',String($('onlysaved').checked));
 $('cards').innerHTML=list.map(p=>{
  const pos=position(p), features=tags(p,'features').map(v=>featureLabels[v]?'<span class="tag feature-tag">'+featureLabels[v]+'</span>':'').join('');
  return '<article class="property'+(selected===p.id?' selected-property':'')+'" id="p-'+p.id+'">'+
   '<div class="property-head"><div><h3>'+p.town+'</h3><div class="property-address">'+p.name+' · '+p.county+' Co.</div></div><span class="pill '+p.status+'">'+shortStatus[p.status]+'</span></div>'+
   '<div class="price-line"><div class="price">'+money(p.price)+'</div><strong>'+p.acres.toLocaleString()+' ac <small>· '+money(p.price==null?null:p.price/p.acres)+'/ac</small></strong></div>'+
   modelCard(p)+'<p class="water"><strong>'+p.water+'</strong></p>'+propertyTags(p)+(features?'<div class="tag-row">'+features+'</div>':'')+zoningCard(p)+
   '<div class="links"><div class="primary-property-actions"><button type="button" class="map-jump" data-map="'+p.id+'" '+(pos?'':'disabled title="No sourced map location"')+'>Map</button><button type="button" class="secondary pdf-action" data-pdf="'+p.id+'" title="Download this property’s one-page PDF brief"><span aria-hidden="true">↓</span> Export PDF Brief</button></div>'+link(p.url,'Listing')+link(mapUrl(p),'Google Maps')+
   '<button type="button" data-save="'+p.id+'" class="secondary '+(saved.has(p.id)?'saved':'')+'" aria-pressed="'+saved.has(p.id)+'">'+(saved.has(p.id)?'Saved ✓':'Save')+'</button></div>'+
   '<details><summary>Details &amp; sources</summary>'+legalDetails(p)+parcelDetail(p)+'<p><strong>Potential:</strong> '+p.assets+'</p><p><strong>Evidence:</strong> '+p.evidence+'</p><p><strong>Check:</strong> '+p.risk+'</p><p class="muted">'+p.source+' · '+p.date+' · '+(p.checked_at?'Observed '+p.checked_at.slice(0,10)+' UTC · ':'Observation date unknown · ')+(pos?(pos.precise?'Sourced parcel point':'Approximate map locality'):'No map point')+'</p>'+(p.extra?link(p.extra,'Second source'):'')+'</details></article>';
 }).join('')||'<div class="empty-results"><p>No properties match your filters.</p><button type="button" data-reset-search>Clear filters</button></div>';
 $('rows').innerHTML=list.map(p=>'<tr><td><a href="#p-'+p.id+'">'+p.town+'</a></td><td>'+statusLabel[p.status]+'</td><td>'+p.acres.toLocaleString()+'</td><td>'+money(p.price)+'</td><td>'+money(p.price==null?null:p.price/p.acres)+'</td><td>'+p.water+'</td><td>'+(zoningLabels[p.zoning_type]||'Unknown')+'</td>'+(reports.size?'<td>'+modelLine(reports.get(p.id))+' · Verify '+reports.get(p.id).unknown.join(', ')+'</td>':'')+'<td>'+p.risk+'</td></tr>').join('');
 renderSaved();renderMap(list);syncPDFScope();
}
function renderSaved(){let list=properties.filter(p=>saved.has(p.id));$('savedlist').innerHTML=list.length?list.map(p=>`<div class="links" style="border-bottom:1px solid #d8e0d4;padding:10px 0"><strong>${p.town} · ${p.acres} acres · ${money(p.price)}</strong>${link(p.url,'Listing')}<button class="secondary" data-save="${p.id}">Remove</button></div>`).join(''):'<p class="muted">No saved properties yet.</p>';}
// Approximate locality anchors, never inferred parcel centroids.
const locality={
 'Ewen|Ontonagon':[46.5327,-89.2769],
 'Evart|Osceola':[43.9003065,-85.2752117],
 'Morley|Mecosta':[43.4908197,-85.445569],
 'Mount Morris|Genesee':[43.1176639,-83.6987294],
 'Twin Lake|Newaygo':[43.3695856,-86.1836261],
 'Eaton Rapids|Eaton':[42.5096716,-84.652986],
 'Scottville|Mason':[43.951101,-86.2798162],
 'Covington|Baraga':[46.5387878,-88.5521443],
 // Census TIGERweb locality points; Sand Creek GNIS 637163 via MyTopo.
 'Saranac|Ionia':[42.927315,-85.2095437],
 'Sand Creek|Lenawee':[41.8258822,-84.1016116],
 'Republic|Iron / Marquette vicinity':[46.4085612,-87.9880131],
 'Ypsilanti|Washtenaw':[42.2443543,-83.6211597]
};
function position(p){if(Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=85&&Math.abs(p.lon)<=180&&['parcel','locality'].includes(p.location_precision)&&p.location_source)return {latlng:[p.lat,p.lon],precise:p.location_precision==='parcel'};const key=plain(p.town)+'|'+plain(p.county);return Object.hasOwn(locality,key)?{latlng:locality[key],precise:false}:null}
function plain(v){return String(v??'').replace(/&(?:amp|lt|gt|quot|#x27);/g,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#x27;':"'"}[x]))}
let map=null, layer=null, markerGroup=null, mapLibrary=null, loading=false, selected=null, lastMapList=[], markerById=new Map();
const mapLayers={
 topo:{url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}',attribution:'USGS The National Map',maxZoom:16},
 imagery:{url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}',attribution:'USDA, USGS The National Map: Orthoimagery',maxZoom:16},
 streets:{url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}
};
function loadLeaflet(){if(window.L)return Promise.resolve();if(mapLibrary)return mapLibrary;mapLibrary=Promise.all([new Promise((resolve,reject)=>{const e=document.createElement('link');e.rel='stylesheet';e.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';e.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';e.crossOrigin='anonymous';e.onload=resolve;e.onerror=()=>{e.remove();reject(Error('Map styles unavailable'))};document.head.append(e)}),new Promise((resolve,reject)=>{const e=document.createElement('script');e.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';e.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';e.crossOrigin='anonymous';e.onload=resolve;e.onerror=()=>{e.remove();reject(Error('Map library unavailable'))};document.head.append(e)})]).catch(e=>{mapLibrary=null;throw e});return mapLibrary}
function switchLayer(){if(!map)return;const options=mapLayers[$('map-mode').value]||mapLayers.topo;if(layer)map.removeLayer(layer);layer=L.tileLayer(options.url,{attribution:options.attribution,maxZoom:options.maxZoom,referrerPolicy:'strict-origin-when-cross-origin',noWrap:true});layer.on('tileerror',()=>{$('map-status').textContent='Some map tiles could not load. Try another layer or use the external map links.'});layer.addTo(map)}
function fitMap(){if(!map)return;const points=lastMapList.map(position).filter(Boolean).map(v=>v.latlng);if(points.length===1)map.setView(points[0],11);else if(points.length)map.fitBounds(points,{padding:[36,36],maxZoom:11,animate:false});else map.setView([44.5,-85.5],6)}
function popup(p,pos){const box=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('p'),water=document.createElement('p'),details=document.createElement('a'),external=document.createElement('a');title.textContent=plain(p.town)+' — '+plain(p.name);meta.textContent=money(p.price)+' · '+p.acres+' acres · '+(pos.precise?'Sourced parcel point':'Approximate locality');water.textContent=plain(p.water)+(reports.size?' · '+modelLine(reports.get(p.id)):'');details.href='#p-'+p.id;details.textContent='View property';external.href=mapUrl(p);external.target='_blank';external.rel='noopener noreferrer';external.textContent='Open Google Maps';const listing=document.createElement('a');listing.href=plain(p.url);listing.target='_blank';listing.rel='noopener noreferrer';listing.textContent='Listing';box.append(title,meta,water,details,document.createElement('br'),listing,document.createElement('br'),external);return box}
function renderMap(list){const changed=list.map(p=>p.id).join(',')!==lastMapList.map(p=>p.id).join(',');lastMapList=list;if(!list.some(p=>p.id===selected))selected=null;const root=$('maplist');root.replaceChildren();if(!list.length){const p=document.createElement('p');p.textContent='No matching properties.';root.append(p)}let mapped=0;for(const [i,p] of list.entries()){const pos=position(p);if(pos)mapped++;const b=document.createElement('button');b.type='button';b.dataset.map=p.id;b.setAttribute('aria-pressed',String(p.id===selected));b.textContent=(i+1)+'. '+plain(p.town)+' · '+p.acres+' acres';const small=document.createElement('small');small.textContent=(reports.size?modelLine(reports.get(p.id))+' · ':'')+statusLabel[p.status]+' · '+(pos?(pos.precise?'Sourced parcel point':'Approximate locality'):'No mapped coordinates');b.append(small);root.append(b)}$('map-status').textContent=mapped+' / '+list.length+' mapped · locality points are approximate.';if(!map)return;markerGroup.clearLayers();markerById.clear();for(const [i,p] of list.entries()){const pos=position(p);if(!pos)continue;const marker=L.marker(pos.latlng,{title:plain(p.town),alt:plain(p.town),icon:L.divIcon({className:'map-dot'+(pos.precise?' exact':''),html:String(i+1),iconSize:[32,32],iconAnchor:[16,16]})});marker.bindPopup(popup(p,pos));marker.on('click',()=>highlightSelection(p.id));marker.addTo(markerGroup);markerById.set(p.id,marker)}if(changed)fitMap()}
function highlightSelection(id){selected=id;document.querySelectorAll('.property').forEach(el=>el.classList.toggle('selected-property',el.id==='p-'+id));for(const b of $('maplist').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.map===id))}
function focusSelection(){const p=lastMapList.find(v=>v.id===selected),marker=markerById.get(selected);if(map&&p&&marker){map.invalidateSize();map.setView(marker.getLatLng(),position(p).precise?15:11,{animate:false});marker.openPopup()}}
async function show(id){const p=lastMapList.find(v=>v.id===id);if(!p||!position(p))return;highlightSelection(id);$('map').scrollIntoView({block:'start',behavior:'auto'});if(!map&&!loading)await $('load-map').onclick();if(map&&selected===id)focusSelection()}
$('load-map').onclick=async()=>{if(loading||map)return;loading=true;$('load-map').disabled=true;$('map-status').textContent='Loading map…';try{await loadLeaflet();$('map-placeholder').hidden=true;$('live-map').hidden=false;map=L.map('live-map',{scrollWheelZoom:false,worldCopyJump:false}).setView([44.5,-85.5],6);markerGroup=L.layerGroup().addTo(map);L.control.scale({imperial:true,metric:true}).addTo(map);switchLayer();renderMap(lastMapList);fitMap();if(selected)focusSelection();if(reviewLot)displayReview();$('fit-map').disabled=false;$('close-map').disabled=false;requestAnimationFrame(()=>map&&map.invalidateSize())}catch(e){if(map){map.remove();map=null} $('live-map').hidden=true;$('map-placeholder').hidden=false;$('map-status').textContent='Interactive map could not load. External map links and all property filters still work.';$('load-map').disabled=false}finally{loading=false}};
$('close-map').onclick=()=>{if(map){map.remove();map=null;layer=null;markerGroup=null;markerById.clear()}$('live-map').hidden=true;$('map-placeholder').hidden=false;$('load-map').disabled=false;$('fit-map').disabled=true;$('close-map').disabled=true;renderMap(lastMapList)};
$('fit-map').onclick=fitMap;$('map-mode').onchange=switchLayer;
$('total').textContent=properties.length;$('active').textContent=properties.filter(p=>p.status==='active').length;$('strict-count').textContent=properties.filter(p=>p.status==='active'&&p.type==='strict').length;const priced=properties.filter(p=>p.status==='active'&&flowMatch(p,'flowing')&&p.price!=null);$('lowest-price').textContent=priced.length?money(Math.min(...priced.map(p=>p.price))):'—';
for(const id of keys)$(id).addEventListener('input',()=>{$('preset').value='custom';render()});$('reset').onclick=()=>{$('preset').value='all';apply(defaults)};$('quick-saved').onclick=()=>{$('onlysaved').checked=!$('onlysaved').checked;$('preset').value='custom';render()};document.addEventListener('click',e=>{if(e.target.closest('[data-reset-search]')){$('reset').click();return}let el=e.target.closest('[data-save]');if(el){let id=el.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);store('saved',[...saved]);render()}let m=e.target.closest('[data-map]');if(m)show(m.dataset.map);const pdf=e.target.closest('[data-pdf]');if(pdf)exportBrief(pdf.dataset.pdf,pdf);});
$('regioncards').innerHTML=regions.map(r=>`<article class="panel"><h3>${r[0]}</h3><small>${r[1]}</small><p>${r[2]}</p>${link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r[1]+' Michigan '+r[0].replace(' / ',' ')),'Explore area')} · ${link('https://www.google.com/search?q='+encodeURIComponent(r[1]+' Michigan acreage land for sale river'),'Search listings')}</article>`).join('');
$('checks').innerHTML=checklist.map((v,i)=>`<label class="check"><input type="checkbox" data-check="${i}" ${done.has(i)?'checked':''}><span>${v}</span></label>`).join('');function checkProgress(){$('progress').textContent=`${done.size} / ${checklist.length} checklist items marked complete.`} $('checks').onchange=e=>{let i=Number(e.target.dataset.check);e.target.checked?done.add(i):done.delete(i);store('checks',[...done]);checkProgress()};checkProgress();function calc(){let gross=Number($('gross').value),ex=Number($('excluded').value),farm=Number($('farm').value),density=Number($('density').value);if([gross,ex,farm,density].some(n=>!Number.isFinite(n)||n<0)||density<=0){$('capacity').textContent='Enter valid nonnegative acreages and a positive density.';return}let net=Math.max(0,gross-ex-farm);$('capacity').textContent=`${net.toLocaleString()} residential acres → approximately ${Math.floor(net/density)} households in this illustrative allocation.`}for(let id of ['gross','excluded','farm','density'])$(id).addEventListener('input',calc);calc();
$('notes').value=notes;$('notes').oninput=()=>store('notes',$('notes').value);$('clear').onclick=()=>{if(confirm('Clear saved properties? Your notes will remain.')){saved.clear();store('saved',[]);render()}};$('print').onclick=()=>window.print();$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('outreach').textContent);$('copy').textContent='Copied'}catch(e){$('copy').textContent='Select and copy the text above'}};$('export').onclick=()=>{let list=properties.filter(p=>saved.has(p.id));if(!list.length){$('storage').textContent='Save at least one property before exporting.';return;}let csv=v=>'"'+String(v??'').replace(/^[\s\u0000-\u001f]*[=+\-@]/,"'$&").replaceAll('"','""')+'"';let rows=[['Town','Address','County','Acres','Listed or historic price USD','Status','Waterways','Evidence','Source URL','Research notes'],...list.map(p=>[p.town,p.name,p.county,p.acres,p.price,statusLabel[p.status],p.water,p.evidence,p.url,$('notes').value])];let u=URL.createObjectURL(new Blob([rows.map(r=>r.map(csv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=u;a.download='permaculture-property-shortlist.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};$('export-results').onclick=()=>{const csv=v=>'"'+String(v??'').replace(/^[\s\u0000-\u001f]*[=+\-@]/,"'$&").replaceAll('"','""')+'"';const rows=[['ID','Town','County','Acres','Advertised price USD','Status','Water','Flow evidence','Design visions','Infrastructure','Evidence level','Source URL','Due diligence','Zoning type','Zoning text','Zoning evidence','Ecovillage compatible','Tiny home compatible','Multi dwelling compatible','Ecovillage lead','Tiny home lead','Multi dwelling lead','Zoning source','Authority lookup','Zoning findings','Parcel IDs','Parcel stage','Parcel ID source','Parcel lookup','Parcel rule source','Parcel findings',...(reports.size?['Model','Households','Min gross acres','Max share USD','Equal share USD','Conflicts','Unknowns','Signals and visit notes','Visit questions']:[])],...visible().map(p=>[p.id,plain(p.town),plain(p.county),p.acres,p.price,statusLabel[p.status],plain(p.water),flowLabels[p.flow_class]||'Unknown',tags(p,'site_types').map(x=>visionLabels[x]).filter(Boolean).join('; '),tags(p,'features').map(x=>featureLabels[x]).filter(Boolean).join('; '),evidenceLabels[p.evidence_level]||'Unknown',plain(p.url),plain(p.risk),p.zoning_type,plain(p.zoning_text),p.zoning_evidence,p.ecovillage_compatible??'unknown',p.tiny_home_compatible??'unknown',p.multi_dwelling_compatible??'unknown',p.ecovillage_lead??false,p.tiny_home_lead??false,p.multi_dwelling_lead??false,plain(p.zoning_source),plain(p.zoning_authority_url),plain(p.zoning_note),plain(p.parcel_ids),p.parcel_stage,plain(p.parcel_id_source),plain(p.parcel_lookup_url),plain(p.parcel_rule_url),plain(p.parcel_findings),...modelCSV(p)])];const u=URL.createObjectURL(new Blob([rows.map(r=>r.map(csv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='property-finder-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('storage').textContent=storageOK?'Local browser storage enabled.':'Browser storage unavailable; export before closing.';render();

function openHashSection(){const id=location.hash.slice(1);const el=document.getElementById(id);const group=el?.closest('details.more-section');if(group)group.open=true;}
window.addEventListener('hashchange',openHashSection);openHashSection();
document.querySelectorAll('a[href="#workspace"],a[href="#privacy"]').forEach(a=>a.addEventListener('click',()=>{const el=document.getElementById(a.getAttribute('href').slice(1));const group=el?.closest('details.more-section');if(group)group.open=true;}));

function briefRecord(p){
 const pos=position(p),clean=Object.fromEntries(Object.entries(p).map(([k,v])=>[k,typeof v==='string'?plain(v):v]));
 const anchor=new URL(location.href);anchor.search='';anchor.hash='p-'+p.id;
 const r=reports.get(p.id);
 const screen=r?Community.models[modelSettings.model].name+' / '+r.homes+' household(s) / '+modelLine(r)+' / Verify '+r.unknown.join(' · '):'';
 return {...clean,screen,status:statusLabel[p.status],evidenceLabel:evidenceLabels[p.evidence_level]||'Not classified',flowLabel:flowLabels[p.flow_class]||'Not classified',vision:tags(p,'site_types').map(v=>visionLabels[v]).filter(Boolean).join(', ')||'Not documented',features:tags(p,'features').map(v=>featureLabels[v]).filter(Boolean).join(', ')||'Not documented',location:pos?(pos.precise?'Sourced parcel point':'Approximate locality')+' ('+pos.latlng.map(n=>n.toFixed(4)).join(', ')+')':'No mapped coordinates',locationSource:plain(p.location_source),mapUrl:mapUrl(p),atlasUrl:anchor.href};
}
function downloadPDF(data,filename){
 const url=URL.createObjectURL(new Blob([data],{type:'application/pdf'})),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);
 try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
function exportBrief(id,button){
 const p=properties.find(v=>v.id===id);if(!p)return;
 try{
  downloadPDF(PropertyBrief.makeBrief(briefRecord(p)),'property-brief-'+p.id+'.pdf');
  $('download-status').textContent='PDF download requested: '+plain(p.town);
  if(button){button.textContent='PDF requested ✓';clearTimeout(button.pdfReset);button.pdfReset=setTimeout(()=>{button.textContent='↓ Export PDF Brief'},2200);}
 }catch(e){$('download-status').textContent='PDF export failed. Please try again.';console.error('PDF brief export failed',e)}
}
function exportInventory(){
 const filtered=$('pdf-scope').value==='filtered',list=filtered?visible():properties;
 if(!list.length){$('download-status').textContent='No properties match the current filters.';return}
 try{
  downloadPDF(PropertyBrief.makeBook(list.map(briefRecord)), 'property-finder-'+(filtered?'filtered':'all')+'-'+list.length+'-properties.pdf');
  $('download-status').textContent='PDF download requested: '+list.length+' properties';
 }catch(e){$('download-status').textContent='PDF export failed. Please try again.';console.error('Inventory PDF export failed',e)}
}
function syncPDFScope(){
 const count=visible().length;
 $('pdf-scope').options[0].textContent='All '+properties.length+' properties';
 $('pdf-scope').options[1].textContent='Filtered results ('+count+')';
 $('export-inventory-pdf').disabled=$('pdf-scope').value==='filtered'&&!count;
}
$('pdf-scope').addEventListener('change',syncPDFScope);
$('export-inventory-pdf').addEventListener('click',exportInventory);
syncPDFScope();

// BEGIN shared parcel-1
// Parcel exchange 1.0. Source lives in Sacred-Geometry-Garden-Templates/shared.
// County tax GIS for screening. No inference of surveyed lines or use permissions.
const ParcelEngine=(()=>{
  const version='parcel-1',provider='US-MI-081',endpoint='https://gis.kentcountymi.gov/agisprod/rest/services/ParcelsPublicView/FeatureServer/0/query';
  const links=id=>({
    'Parcel Mapper':'https://gis.kentcountymi.gov/public/publicviewerjs/'+(id?'index.html?ppn='+format(id):''),
    'Property Search':'https://app.kentcountymi.gov/PropertySearch/appStart',
    'Recorded deeds':'https://www.kentcountymi.gov/1892/Online-Deeds-Search'
  });
  const format=id=>id.replace(/^(..)(..)(..)(...)(...)$/,'$1-$2-$3-$4-$5');
  const parts=g=>g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];
  function geometryOK(g){
    let count=0;
    const polys=parts(g);
    return Array.isArray(polys)&&polys.length>0&&polys.every(poly=>Array.isArray(poly)&&poly.length>0&&poly.every(r=>{
      if(!Array.isArray(r)||r.length<4||(count+=r.length)>12000||
         !r.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>-86.2&&p[0]<-85&&p[1]>42.6&&p[1]<43.5))return false;
      const [x,y]=r[0];
      return x===r.at(-1)[0]&&y===r.at(-1)[1]&&Math.abs(r.slice(1).reduce((sum,[a,b],i)=>sum+(a-x)*(r[i][1]-y)-(b-y)*(r[i][0]-x),0))>1e-14;
    }));
  }
  function valid(f){
    const a=f?.properties;
    return f?.type==='Feature'&&a?.schema===version&&a.provider===provider&&a.source===endpoint&&a.crs==='EPSG:4326'&&
      typeof a.parcelId==='string'&&/^41\d{10}$/.test(a.parcelId)&&f.id===provider+'-'+a.parcelId&&
      [a.street,a.city].every(x=>typeof x==='string'&&x.length<=110)&&[true,false,null].includes(a.condo)&&
      (a.acres===null||Number.isFinite(a.acres)&&a.acres>=0)&&typeof a.retrieved==='string'&&Number.isFinite(Date.parse(a.retrieved))&&geometryOK(f.geometry);
  }
  function normalize(raw,when=new Date().toISOString()){
    const a=raw.properties||{},clean=v=>String(v??'').trim(),parcelId=clean(a.PPN_TEXT);
    const f={type:'Feature',id:provider+'-'+parcelId,geometry:raw.geometry,properties:{
      schema:version,provider,parcelId,street:clean(a.PROPERTYADDRESS),city:clean(a.PROPADDRESSCITY),
      acres:a.ACREAGE??null,condo:({yes:true,no:false})[clean(a.CONDO_FLAG).toLowerCase()]??null,
      crs:'EPSG:4326',source:endpoint,retrieved:when,precision:'tax map',rights:'Check county terms before redistribution',records:links(parcelId)
    }};
    if(!valid(f))throw Error('Invalid county feature. Check Parcel Mapper.');
    return f;
  }
  function where(q){
    const id=q.replace(/[ -]/g,'');
    if(/^41\d{10}$/.test(id))return "PPN_TEXT = '"+id+"'";
    const names={STREET:'ST',AVENUE:'AVE',BOULEVARD:'BLVD',ROAD:'RD',LANE:'LN',DRIVE:'DR',COURT:'CT',CIRCLE:'CIR',PARKWAY:'PKWY',PLACE:'PL',NORTH:'N',EAST:'E',SOUTH:'S',WEST:'W',NORTHEAST:'NE',SOUTHEAST:'SE',NORTHWEST:'NW',SOUTHWEST:'SW'};
    const w=q.trim().split(',')[0].toUpperCase().replaceAll('.','').split(/\s+/).map(v=>names[v]||v);
    if(!/^\d{1,6}[A-Z]?$/.test(w[0])||!w[1]||w.length>16||!w.every(v=>/^[A-Z0-9-]{1,36}$/.test(v)))throw Error('Enter a numbered street or a 12-digit Kent County parcel ID.');
    const i=w.findIndex((v,j)=>j>1&&['NE','NW','SE','SW','MI','MICHIGAN'].includes(v));
    return "PROPERTYADDRESS LIKE '"+w.slice(0,i<0?w.length:i+Number(!w[i].startsWith('MI'))).join(' ')+"%'";
  }
  async function query(q,signal){
    const params=new URLSearchParams({where:where(q),outFields:'PPN_TEXT,PROPERTYADDRESS,PROPADDRESSCITY,ACREAGE,CONDO_FLAG',outSR:4326,returnGeometry:true,f:'geojson',resultRecordCount:12});
    const response=await fetch(endpoint+'?'+params,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('County service unavailable. Try Parcel Mapper.');
    const data=await response.json();
    if(!Array.isArray(data.features)||data.error)throw Error('County service returned no usable response.');
    return data.features.slice(0,12).map(f=>normalize(f));
  }
  function inside([x,y],r){
    let yes=false;
    for(let i=0,j=r.length-1;i<r.length;j=i++){
      const [a,b]=r[i],[c,d]=r[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
    }
    return yes;
  }
  // Single-ring footprint vs a parcel in the same coordinate system. Test edges
  // and enclosed holes in addition to corners, including touching segments.
  function relation(r,polys){
    const side=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
    const hit=(a,b,c,d)=>Math.max(a[0],b[0])>=Math.min(c[0],d[0])&&Math.max(c[0],d[0])>=Math.min(a[0],b[0])&&Math.max(a[1],b[1])>=Math.min(c[1],d[1])&&Math.max(c[1],d[1])>=Math.min(a[1],b[1])&&side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0;
    for(const poly of polys)for(const ring of poly){
      if(inside(ring[0],r))return 'Check edge';
      for(let j=0;j<ring.length;j++)for(let i=0;i<r.length;i++)if(hit(r[i],r[(i+1)%r.length],ring[j],ring[(j+1)%ring.length]))return 'Check edge';
    }
    return polys.some(poly=>inside(r[0],poly[0])&&!poly.slice(1).some(h=>inside(r[0],h)))?'Inside':'Outside';
  }
  const label=f=>[f.properties.street,f.properties.city].filter(Boolean).join(', ')||'Unaddressed parcel';
  const detail=f=>{const a=f.properties;return format(a.parcelId)+(a.acres===null?'':' · '+a.acres.toFixed(3)+' ac')+(a.condo?' · Condo':'')};
  return Object.freeze({version,provider,endpoint,links,format,parts,valid,normalize,where,query,relation,label,detail});
})();
// Both applications provide their own map and storage callbacks.
function parcelPanel(host,{get,choose,clear,review=()=>''}){
  const P=ParcelEngine,root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
    :host{display:block;color:#153e38;font:14px/1.45 system-ui;text-align:left}
    input,button{box-sizing:border-box;background:#fff;color:inherit;border:1px solid #afc4bb;border-radius:9px;padding:9px;font:600 14px system-ui;min-height:42px;cursor:pointer}
    input[type=search]{font:16px system-ui;flex:1;min-width:110px;cursor:text}
    .row,nav{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}small{display:block;margin:6px 0}
    a{color:#086659;font-size:13px;font-weight:650}nav{gap:12px}
    #search{background:#136453;color:white}#matches{max-height:31vh;overflow:auto}
    #matches button{display:block;text-align:left;width:100%;margin:4px 0}#msg{color:#82430e}
    #active{background:#e5f1eb;border-radius:12px;padding:12px;margin:12px 0;overflow-wrap:anywhere}
    #title{font-weight:700}#audit{margin-top:6px}
  </style>
  <label for="q">Kent County, MI · street or parcel ID</label>
  <div class="row"><input type="search" id="q" maxlength="180" autocomplete="off" placeholder="4055 Maple St SW"><button id="search">Search</button></div>
  <small>Search sends the street or ID to Kent County GIS. Check the city and parcel number before choosing.</small>
  <div id="msg" role="status"></div><div id="matches"></div>
  <div id="active" hidden><div id="title"></div><div id="detail"></div><small id="source"></small><div id="audit"></div>
  <div class="row"><button id="view">View lot</button><button id="save">GeoJSON ↓</button><button id="remove">Remove</button></div></div>
  <div class="row"><button id="open">Import parcel GeoJSON</button><input hidden id="file" type="file" accept=".json,.geojson"></div>
  <nav></nav>
  <small>Use the parcel number to check the legal description and records. Tax maps support planning only. Verify boundaries and building locations against a survey or as-built plan.</small>`;
  const $=id=>root.getElementById(id),msg=t=>$('msg').textContent=t;
  let request,sequence=0;
  function reset(){sequence++;request?.abort();$('matches').replaceChildren();msg('')}
  function update(q){
    reset();const f=get();$('active').hidden=!f;
    if(q!==undefined)$('q').value=q;
    const nav=root.querySelector('nav');nav.replaceChildren();
    for(const [title,url] of Object.entries(P.links(f?.properties.parcelId))){
      const a=document.createElement('a');a.href=url;a.textContent=title+' ↗';a.target='_blank';a.rel='noopener noreferrer';nav.append(a);
    }
    if(!f)return;
    $('title').textContent=P.label(f);$('detail').textContent=P.detail(f);
    $('source').textContent='Kent County tax map · retrieved '+f.properties.retrieved.slice(0,10)+' · verify imported files independently';
    $('audit').textContent=review(f);
  }
  function select(f){
    try{choose(f);update(P.label(f))}catch(e){msg(e.message)}
  }
  function show(list){
    msg(list.length?'Select the correct lot. Up to 12 candidates shown.':'No match. Try the house number and street name only.');
    for(const f of list){
      const b=document.createElement('button'),d=document.createElement('small');b.textContent=P.label(f);d.textContent=P.detail(f);
      b.append(d);b.onclick=()=>select(f);$('matches').append(b);
    }
  }
  async function search(){
    reset();const token=sequence,ctrl=request=new AbortController(),timer=setTimeout(()=>ctrl.abort(),18000);
    msg('Checking county parcels…');
    try{const list=await P.query($('q').value.trim(),ctrl.signal);if(token===sequence)show(list)}
    catch(e){if(token===sequence)msg(ctrl.signal.aborted?'Search timed out. Try Parcel Mapper.':e.message)}
    finally{clearTimeout(timer)}
  }
  $('q').oninput=reset;$('q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search()}};
  $('search').onclick=search;$('view').onclick=()=>select(get());$('remove').onclick=()=>{clear();update('')};
  $('save').onclick=()=>{
    const f=get(),url=URL.createObjectURL(new Blob([JSON.stringify(f)],{type:'application/geo+json'})),a=document.createElement('a');
    a.href=url;a.download=f.id+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  };
  $('open').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    reset();const token=sequence,file=$('file').files[0];$('file').value='';if(!file)return;
    try{
      if(file.size>2e6)throw Error();
      const f=JSON.parse(await file.text());if(token!==sequence)return;
      if(!P.valid(f))throw Error();show([f]);msg('Imported file · check against the county record before selecting.');
    }catch{if(token===sequence)msg('Choose a valid parcel-1 GeoJSON file under 2 MB.')}
  };
  update();return {update,reset,search};
}
// END shared parcel-1
// Private map review only. Never promote listing attributes or jurisdiction.
let reviewLot=null,reviewLayer=null;
function displayReview(){
 if(!map||!reviewLot)return;
 reviewLayer?.remove();
 reviewLayer=L.geoJSON(reviewLot.geometry,{interactive:false,smoothFactor:0,style:{color:'#bd6114',weight:4,fillOpacity:.08}}).addTo(map);
 map.fitBounds(reviewLayer.getBounds(),{padding:[20,20],maxZoom:18,animate:false});
}
parcelPanel($('parcelHost'),{
 get:()=>reviewLot,
 choose(f){reviewLot=f;displayReview()},
 clear(){reviewLot=null;reviewLayer?.remove();reviewLayer=null},
 review(){return 'Load the map to view the lot. This separate review leaves listings and zoning status unchanged.'}
});

// Open a draft only on explicit submission. Never include saved notes or map state.
$('new-request').onclick=()=>$('request-dialog').showModal();
$('request-cancel').onclick=()=>$('request-dialog').close();
$('request-form').onsubmit=event=>{
  event.preventDefault();
  const area=$('rq-area').value.trim();
  const price=$('rq-price').valueAsNumber,acres=$('rq-acres').valueAsNumber;
  const needs=$('rq-needs').value.trim().replace(/\s+/g,' ');
  const issue=new URL('https://github.com/Aggredicus/Permaculture-Property-Finder/issues/new');
  issue.searchParams.set('title','[Property request] '+area);
  issue.searchParams.set('body',[
    '<!-- finder-property-request-v1 -->',
    'Please research new property listings matching these criteria.',
    '',
    '    Search area: '+area,
    '    Maximum price: '+(Number.isFinite(price)?money(price):'Any'),
    '    Minimum acres: '+(Number.isFinite(acres)?acres:'Any'),
    '    Priorities: '+(needs||'Open'),
    '',
    'Please include listing links, dates checked and any unresolved questions.'
  ].join('\n'));
  const link=document.createElement('a');
  link.href=issue.href;
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.click();
  $('request-dialog').close();
};
