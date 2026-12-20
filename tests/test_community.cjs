'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../assets/community.js');
const village=C.profile('village');
const fixture={acres:8,price:300000,status:'active',site_types:['habitat','restoration'],
  features:['house','fields','well','septic','solar','barn'],multi_dwelling_lead:true};

test('essential links stay unknown and a general housing lead cannot confirm density',()=>{
  const r=C.evaluate(fixture,village);
  assert.equal(r.share,100000);
  assert.ok(r.unknown.includes('Local connections'));
  assert.ok(r.unknown.includes('Permission for 3 permanent homes'));
  assert.ok(r.unknown.some(x=>x.includes('utility capacity')));
  assert.ok(C.matches(r,'review'));
  assert.ok(!C.matches(r,'signal'));
  assert.equal(r.conflicts.length,0);
  const district={...fixture,parcel_stage:'district-confirmed',zoning_evidence:'official-parcel',multi_dwelling_compatible:true};
  assert.ok(C.evaluate(district,village).unknown.includes('Permission for 3 permanent homes'));
});

test('a documented restriction outranks ecological benefits and listing claims',()=>{
  const blocked=C.evaluate({...fixture,parcel_stage:'district-confirmed',zoning_evidence:'official-parcel',
     multi_dwelling_compatible:false},village,{network:'seen'});
  const unknown=C.evaluate({...fixture,features:[]},village);
  assert.ok(C.compare(blocked,unknown)>0);
  assert.ok(!C.matches(blocked,'clear'));
  assert.ok(C.matches(blocked,'conflict'));
  const dispute=C.evaluate({...fixture,zoning_evidence:'conflict',multi_dwelling_compatible:false},village);
  assert.ok(dispute.unknown.includes('Conflicting zoning evidence'));
  assert.equal(dispute.conflicts.length,0);
});

test('gross area and equal purchase shares are bounds, missing prices remain unknown',()=>{
  const f={...village,share:'100000'};
  assert.deepEqual(C.evaluate(fixture,f).conflicts,[]);
  const below=C.evaluate({...fixture,price:300001,acres:7.9},f);
  assert.equal(below.conflicts.length,2);
  for(const p of [{price:null},{status:'history'},{status:'pending'}]){
    const r=C.evaluate({...fixture,...p},f);
    assert.equal(r.share,null);
    assert.ok(r.unknown.includes('Current asking price'));
  }
});

test('observations are separate from evidence, priorities control gaps and exclusions',()=>{
  const r=C.evaluate(fixture,village,{network:'seen'});
  assert.ok(C.matches(r,'signal'));
  assert.ok(r.unknown.length>0);
  assert.ok(C.matches(C.evaluate(fixture,village,{network:'issue'}),'conflict'));
  const ignore=C.evaluate(fixture,{...village,network:'off'},{network:'issue'});
  assert.ok(!ignore.rows.some(x=>x.id==='network'));
  assert.equal(ignore.conflicts.length,0);
  assert.ok(!C.evaluate(fixture,{...village,network:'want'}).unknown.includes('Local connections'));
  assert.equal(C.evaluate(fixture,village,{well:'issue'}).conflicts.length,0);
});

test('teaching and workshop use need separate review, passive acreage is not evidence',()=>{
  for(const id of ['teaching','workshop']){
    const r=C.evaluate({acres:300},C.profile(id));
    assert.equal(r.signals.length,0);
    assert.ok(r.unknown.some(x=>/workshop/i.test(x)));
    assert.ok(!r.unknown.some(x=>x.includes('multiple dwellings')));
  }
  assert.equal(C.profile('coop').homes,'5');
  assert.equal(C.profile('unrecognized').model,'off');
});
