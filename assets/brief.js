/* Local, dependency-free, single- and multi-page PDF 1.4 generator. */
(function(root){
'use strict';
const ascii=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[–—−]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/·/g,' / ').replace(/[^\x20-\x7e]/g,' ').replace(/\s+/g,' ').trim();
const literal=v=>'('+ascii(v).replace(/[\\()]/g,'\\$&')+')';
const fmt=n=>typeof n==='number'&&Number.isFinite(n)?'$'+Math.round(n).toLocaleString('en-US'):'Unknown';
const legalStatus=(p,k)=>p[k+'_compatible']===true?'yes':p[k+'_compatible']===false?'no':p[k+'_lead']===true?'lead, unverified':'unknown';
const safeUrl=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
const colors={green:'0.09 0.23 0.18',sage:'0.92 0.95 0.90',ink:'0.12 0.20 0.17',muted:'0.32 0.40 0.36',blue:'0.10 0.34 0.46',line:'0.81 0.85 0.82',white:'1 1 1'};
const width=(s,size)=>[...s].reduce((n,c)=>n+('ilI.,:;!|\' '.includes(c)?0.31:'MW@%&'.includes(c)?0.97:'ABCDEFGHKNOPQRSTUVXYZ'.includes(c)?0.74:0.62)*size,0);
function wrap(value,size,w){const words=ascii(value).split(' '),out=[];let line='';for(let word of words){while(width(word,size)>w){let n=1;while(n<word.length&&width(word.slice(0,n+1),size)<=w)n++;if(line){out.push(line);line=''}out.push(word.slice(0,n));word=word.slice(n)}const next=line?line+' '+word:word;if(line&&width(next,size)>w){out.push(line);line=word}else line=next}if(line)out.push(line);return out.length?out:['Not documented']}
function renderPage(p,page,total){
 const blocks=[],annots=[];let clipped=false;
 const rect=(x,y,w,h,c)=>blocks.push(c+' rg '+x+' '+y+' '+w+' '+h+' re f');
 const text=(x,y,s,size=10,bold=false,c=colors.ink)=>blocks.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+c+' rg 1 0 0 1 '+x+' '+y+' Tm '+literal(s)+' Tj ET');
 const line=(x,y,w)=>blocks.push(colors.line+' RG 0.6 w '+x+' '+y+' m '+(x+w)+' '+y+' l S');
 const shortened=(s,size,w)=>{let a=ascii(s);while(width(a,size)>w-15&&a.length){a=a.slice(0,-1);clipped=true}return a===ascii(s)?a:a.trimEnd()+'...'};
 const addLink=(x,y,label,url)=>{const dest=safeUrl(url);if(!dest)return;const clean=ascii(label),w=Math.min(width(clean,9)+6,165);text(x,y,clean,9,true,colors.blue);annots.push('<< /Type /Annot /Subtype /Link /Rect ['+x+' '+(y-3)+' '+(x+w)+' '+(y+11)+'] /Border [0 0 0] /A << /S /URI /URI '+literal(dest)+' >> >>')};
 rect(0,674,612,118,colors.green);
 text(36,764,'PERMACULTURE PROPERTY FINDER  /  PURCHASE BRIEF',9,true,colors.white);
 text(36,731,shortened(p.town||'Property',25,540),25,true,colors.white);
 text(36,706,shortened((p.name||'')+'  |  '+(p.county||'')+' County, Michigan',11,540),11,false,colors.white);
 text(36,687,shortened('Status: '+(p.status||'Unknown')+'  /  '+(p.evidenceLabel||'Listing evidence'),9,540),9,false,colors.white);
 const stats=[['ASKING PRICE',fmt(p.price)],['ACREAGE',Number.isFinite(p.acres)?p.acres.toLocaleString('en-US')+' ac':'Unknown'],['PRICE / ACRE',p.price!=null&&p.acres>0?fmt(p.price/p.acres):'Unknown']];
 stats.forEach((v,i)=>{const x=36+i*184;rect(x,605,172,52,colors.sage);text(x+10,639,v[0],8,true,colors.muted);text(x+10,618,shortened(v[1],18,150),18,true)});
 const sections=[
  ...(p.screen?[['COMMUNITY SCREEN / ESTIMATES ONLY',p.screen]]:[]),
  ['WATER & LANDSCAPE',p.water+' | '+p.flowLabel],
  ['DESIGN OPPORTUNITIES',p.vision],
  ['ZONING & HOUSING', (p.zoning_text||'Unknown')+' / '+(p.zoning_evidence||'unverified')+'; Eco: '+legalStatus(p,'ecovillage')+'; Tiny: '+legalStatus(p,'tiny_home')+'; Multi: '+legalStatus(p,'multi_dwelling')],
  ['DOCUMENTED FEATURES',p.features],
  ['SITE POTENTIAL',p.assets],
  ['EVIDENCE & LIMITATIONS',p.evidence],
  ['PURCHASE DUE DILIGENCE',p.risk],
  ['OBSERVATION',p.source+' | '+p.date+' | '+p.location]
 ];
 let y=582;
 for(let i=0;i<sections.length;i++){
  const [label,value]=sections[i];const remaining=sections.length-i-1;const available=Math.max(1,Math.floor((y-127-remaining*35-20)/13));const max=Math.min(available,i===5?5:4);let lines=wrap(value||'Not documented',10,540);
  if(lines.length>max){lines=lines.slice(0,max);lines[max-1]=shortened(lines[max-1],10,520)+' ...';clipped=true}
  text(36,y,label,8,true,colors.green);y-=15;
  for(const v of lines){text(36,y,v,10);y-=13}
  y-=7;
 }
 line(36,119,540);text(36,105,'SOURCE LINKS',8,true,colors.green);
 addLink(36,87,'Property listing',p.url);addLink(177,87,'Google Maps',p.mapUrl);addLink(316,87,'Second source',p.extra);addLink(455,87,'Location evidence',p.locationSource);
 addLink(36,70,'Open property in atlas',p.atlasUrl);addLink(225,70,'Zoning source',p.zoning_source);addLink(390,70,'Parcel lookup',p.parcel_lookup_url||p.zoning_authority_url);
 if(clipped)text(36,54,'Some long fields abbreviated; see the complete atlas record.',8,false,colors.muted);
 text(36,40,'Housing leads are not approvals; confirm the parcel, ordinance and occupancy rights.',8,false,colors.muted);
 text(36,26,'Verify availability, water flow, buildable upland, soils, access, utilities and permissions.',8,false,colors.muted);
 text(505,26,String(page).padStart(2,'0')+' / '+String(total).padStart(2,'0'),8,true,colors.muted);
 const stream=blocks.join('\n')+'\n';
 return {stream,annots};
}
function makeBook(properties){
 if(!Array.isArray(properties)||!properties.length)throw Error('No properties selected');
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 const add=s=>{objects.push(s);return objects.length};
 const kids=[];
 for(const [i,p] of properties.entries()){
  const {stream,annots}=renderPage(p,i+1,properties.length);
  const page=add(''),content=add('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
  const refs=annots.map(add);
  objects[page-1]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+content+' 0 R'+(refs.length?' /Annots ['+refs.map(n=>n+' 0 R').join(' ')+']':'')+' >>';
  kids.push(page+' 0 R');
 }
 objects[1]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((s,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+s+'\nendobj\n'});const xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return new TextEncoder().encode(pdf);
}
function makeBrief(p){return makeBook([p])}
if(typeof module==='object'&&module.exports)module.exports={makeBrief,makeBook};else root.PropertyBrief=Object.freeze({makeBrief,makeBook});
})(typeof globalThis==='object'?globalThis:this);
