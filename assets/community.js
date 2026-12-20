// Community scenarios screen the tagged inventory. A listing signal never grants permission.
'use strict';
const Community = (() => {
  const models = {
    village: {name:'Regenerative village', homes:3, acres:8, essential:['food','well','septic','home','network']},
    teaching: {name:'Teaching farm', homes:1, acres:5, essential:['food','well','septic','gather','network','learn']},
    workshop: {name:'Appropriate technology site', homes:1, acres:2, essential:['gather','solar','reuse']},
    coop: {name:'Housing cooperative', homes:5, acres:10, essential:['home','well','septic','network','privacy']}
  };
  // A field observation is entered locally. Never infer social values from people or locations.
  const criteria = [
    ['food','Earth Care','Growing food','fields fruit greenhouse pasture','Where are the productive soils, irrigation and space to preserve food?'],
    ['habitat','Earth Care','Habitat & restoration','woodland habitat restoration','Which areas need protection or restoration before siting paths or homes?'],
    ['solar','Earth Care','Solar equipment','solar','What output, condition and interconnection rights can be documented?'],
    ['reuse','Earth Care','Compost & material reuse','','Is there a suitable area for composting, repairs and material recovery?'],
    ['home','People Care','House or cabin','house','Which structures are safe, accessible and approved for year-round occupancy?'],
    ['well','People Care','Well','well','Can water quality and sustained yield support residents, gardens and guests?'],
    ['septic','People Care','Septic system','septic','What wastewater capacity and replacement area will the health authority approve?'],
    ['learn','People Care','Learning & play space','','Can children reach gardens and learning areas away from traffic, machinery and hazards?'],
    ['privacy','People Care','Private & quiet spaces','','Can residents retreat, meet in confidence and opt out of public activities?'],
    ['gather','Fair Share','Barn or outbuilding','barn','Could a shared workshop, arts space or kitchen meet fire, accessibility and building requirements?'],
    ['livelihood','Fair Share','Farm sales facility','retail','Which sales, preservation or teaching activities could support shared costs?'],
    ['network','Fair Share','Local connections','','Which farms, co-ops, libraries, trades, transport and care services are within practical reach?']
  ].map(([id,group,label,tags,question])=>({id,group,label,tags:tags?tags.split(' '):[],question}));
  const priorities = {must:'Essential',want:'Preferred',off:'Irrelevant'};
  const defaults = {model:'off',homes:'3',gross:'8',share:'',screen:'all',
    ...Object.fromEntries(criteria.map(c=>[c.id,'want']))};

  function profile(model) {
    if (!Object.hasOwn(models,model)) return {...defaults};
    const m=models[model];
    return {...defaults,model,homes:String(m.homes),gross:String(m.acres),
      ...Object.fromEntries(m.essential.map(k=>[k,'must']))};
  }

  function evaluate(p, f, field={}) {
    const homes=Number(f.homes);
    const share=p.status==='active' && Number.isFinite(p.price) ? p.price/homes : null;
    const conflicts=[], unknown=['Buildable area and utility capacity'], questions=[];
    for (const key of ['gross','share']) {
      if (f[key] && (!Number.isFinite(+f[key]) || +f[key]<0)) conflicts.push('Invalid '+(key==='gross'?'acreage':'budget'));
    }
    if (p.status!=='active') unknown.push('Current availability');
    if (+f.gross>0 && Number.isFinite(+f.gross)) {
      if (!Number.isFinite(p.acres)) unknown.push('Gross acreage');
      else if (p.acres<+f.gross) conflicts.push('Below acreage target');
    }
    if (f.share && +f.share>=0 && Number.isFinite(+f.share)) {
      if (share===null) unknown.push('Current asking price');
      else if (share>Number(f.share)) conflicts.push('Over budget per household');
    }
    const district=p.parcel_stage==='district-confirmed' && p.zoning_evidence==='official-parcel';
    if (!district) unknown.push(p.zoning_evidence==='conflict'?'Conflicting zoning evidence':'Parcel and zoning district');
    if (homes>1 && district && p.multi_dwelling_compatible===false)
      conflicts.push('Multiple dwellings restricted');
    else unknown.push('Permission for '+homes+' permanent '+(homes===1?'home':'homes'));
    // A general multi-dwelling flag does not specify a dwelling count.
    if (f.model==='teaching') unknown.push('Public workshops and visitor use');
    if (f.model==='workshop') unknown.push('Workshop and demonstration use');
    if (f.model==='coop') unknown.push('Cooperative occupancy and title restrictions');
    if (f.model==='village') {
      if (district && p.ecovillage_compatible===false) conflicts.push('Ecovillage use restricted');
      else if (!(district && p.ecovillage_compatible===true)) unknown.push('Ecovillage use');
    }
    questions.push('Planning office · Which tax parcels, overlays and adopted rules apply to '+homes+' permanent '+(homes===1?'home':'homes')+'? Which uses need separate approval?',
      'Site review · Check contiguous buildable land, emergency access, water supply and wastewater capacity.',
      'Shared costs · Check title, covenants, shared ownership, improvements, reserves and exit terms.');
    if (['teaching','workshop'].includes(f.model)) questions.push('Public use · What approvals, accessible routes, parking and sanitation are required for events?');

    const rows=criteria.filter(c=>f[c.id]!=='off').map(c=>{
      const tags=c.id==='habitat'?p.site_types:p.features;
      const hits=c.tags.filter(k=>tags?.includes(k));
      const note=!c.tags.length && ['seen','issue'].includes(field[c.id])?field[c.id]:'';
      const must=f[c.id]==='must';
      if (must && note==='issue') conflicts.push(c.label+' (visit concern)');
      else if (must && !hits.length && !note) unknown.push(c.label);
      questions.push(c.label+' · '+c.question);
      return {...c,hits,note,must,signal:!!hits.length||note==='seen'};
    });
    const signals=rows.filter(c=>c.signal);
    const essential=signals.filter(c=>c.must).length;
    const state=conflicts.length?'conflict':'review';
    return {homes,share,rows,conflicts,unknown,signals,essential,state,questions,active:p.status==='active'};
  }

  // Hard conflicts always come last. Within each group keep current advertisements first.
  function compare(a,b) {
    return Boolean(a.conflicts.length)-Boolean(b.conflicts.length) ||
      Number(b.active)-Number(a.active) || a.unknown.length-b.unknown.length ||
      b.essential-a.essential || b.signals.length-a.signals.length ||
      (a.share??Infinity)-(b.share??Infinity) || 0;
  }
  function matches(r,screen) {
    return screen==='all' || (screen==='clear' && !r.conflicts.length) ||
      (screen==='review' && r.rows.some(c=>c.must && !c.signal && !c.note) && !r.conflicts.length) ||
      (screen==='conflict' && r.conflicts.length>0) ||
      (screen==='signal' && !r.conflicts.length && r.signals.length>0 && r.rows.every(c=>!c.must || c.signal));
  }
  return {models,criteria,priorities,defaults,profile,evaluate,compare,matches};
})();
if (typeof module!=='undefined') module.exports=Community;
