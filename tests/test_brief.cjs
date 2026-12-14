'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {makeBrief,makeBook}=require('../assets/brief.js');
const db=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/database.json'),'utf8'));
const target=process.env.BRIEF_TEST_DIR||fs.mkdtempSync(path.join(os.tmpdir(),'atlas-pdf-'));
fs.mkdirSync(target,{recursive:true});
for(const p of db.properties){
 const data=makeBrief({...p,flowLabel:p.flow_class,vision:(p.site_types||[]).join(', '),features:(p.features||[]).join(', '),location:'Approximate locality',evidenceLabel:p.evidence_level,mapUrl:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.town),atlasUrl:'https://example.org/#p-'+p.id});
 const s=Buffer.from(data).toString('ascii');assert.ok(s.startsWith('%PDF-1.4'));assert.match(s,/\/Count 1\b/);assert.match(s,/\/Subtype \/Link/);assert.match(s,/ZONING & HOUSING/);assert.match(s,/Zoning source/);
 const x=Number(s.match(/startxref\n(\d+)/)[1]);assert.equal(s.slice(x,x+4),'xref');
 const offsets=s.slice(x).split('\n').slice(3,3+Number(s.slice(x).split('\n')[1].split(' ')[1])-1);
 offsets.forEach((row,i)=>{const offset=Number(row.slice(0,10));assert.equal(s.slice(offset,offset+String(i+1).length+6),(i+1)+' 0 obj')});
 assert.ok(!s.includes('Some long fields abbreviated'),p.id+' unexpectedly truncated');
 fs.writeFileSync(path.join(target,p.id+'.pdf'),data);
}
const hostile=Buffer.from(makeBrief({town:'(test)\\',url:'javascript:alert(1)',assets:'a '.repeat(20000),water:'test',name:'test'})).toString('ascii');assert.ok(!hostile.includes('javascript:'));assert.match(hostile,/Some long fields abbreviated/);
console.log('Generated and structurally checked '+db.properties.length+' one-page PDF briefs at '+target);

const bookRows=db.properties.map(p=>({...p,flowLabel:p.flow_class,vision:(p.site_types||[]).join(', '),features:(p.features||[]).join(', '),location:'Approximate locality',evidenceLabel:p.evidence_level,mapUrl:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.town),atlasUrl:'https://example.org/#p-'+p.id}));
function inspectBook(rows,name){
 const bytes=makeBook(rows),s=Buffer.from(bytes).toString('ascii');assert.match(s,new RegExp('/Count '+rows.length+'\\b'));assert.equal((s.match(/\/Type \/Page\b/g)||[]).length,rows.length);
 assert.ok(s.includes('01 / '+String(rows.length).padStart(2,'0')));assert.ok(s.includes(String(rows.length).padStart(2,'0')+' / '+String(rows.length).padStart(2,'0')));
 const x=Number(s.match(/startxref\n(\d+)/)[1]);assert.equal(s.slice(x,x+4),'xref');const count=Number(s.slice(x).split('\n')[1].split(' ')[1]);
 s.slice(x).split('\n').slice(3,3+count-1).forEach((row,i)=>{const offset=Number(row.slice(0,10));assert.equal(s.slice(offset,offset+String(i+1).length+6),(i+1)+' 0 obj')});
 assert.ok(!s.includes('Some long fields abbreviated'));
 fs.writeFileSync(path.join(target,name+'.pdf'),bytes);
}
inspectBook(bookRows,'inventory-all');inspectBook(bookRows.slice(0,3),'inventory-filtered');assert.throws(()=>makeBook([]));
console.log('Validated full and filtered multi-page inventories');
