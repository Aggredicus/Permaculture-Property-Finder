#!/usr/bin/env python3
"""Portable report validation, database history, and static site generation."""
import argparse, datetime as dt, hashlib, html, json, math, re, sys
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]
QUERY=ROOT/'queries/ecovillage.json'; DB=ROOT/'data/database.json'
FIELDS='id name town county area acres price status type water evidence assets risk source url date'.split()
def read(p): return json.loads(Path(p).read_text(encoding='utf-8'))
def digest(v): return hashlib.sha256(json.dumps(v,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def now(): return dt.datetime.now(dt.timezone.utc)
RESEARCH_TZ=ZoneInfo('America/Detroit')
def research_day(t): return t.astimezone(RESEARCH_TZ).date()
def fresh_observation(p, instant):
    try:
        checked=stamp(p['checked_at'])
        return (p.get('check_outcome')=='checked' and checked<=instant
                and research_day(checked)==research_day(instant)
                and isinstance(p.get('verification_sources'),list)
                and bool(p['verification_sources'])
                and all(isinstance(s,dict) and s.get('url') and s.get('finding','').strip() for s in p['verification_sources']))
    except (ValueError,KeyError,TypeError,AttributeError):
        return False
def review_plan(d, instant=None):
    instant=instant or now()
    due=[dict(id=p['id'],url=p['url'],checked_at=p.get('checked_at')) for p in d['properties'] if not fresh_observation(p,instant)]
    complete=False
    r=d.get('run')
    if r and not due:
        try:
            q=query()
            complete=(research_day(stamp(r['completed_at']))==research_day(instant)
                      and stamp(r['completed_at'])<=instant
                      and r['query_hash']==digest(q)
                      and d==materialize(r))
            if complete: validate(r,q)
        except (ValueError,KeyError,TypeError,OSError,AttributeError):
            complete=False
    return dict(research_day=str(research_day(instant)),timezone='America/Detroit',total=len(d['properties']),reused=len(d['properties'])-len(due),due=due,zoning_followup=[dict(id=p['id'],source=p.get('zoning_source',p['url']),authority=p.get('zoning_authority_url',''),reason='Official parcel and permitted-use determination outstanding') for p in d['properties'] if p.get('zoning_evidence')!='official-parcel' or any(p.get(k+'_compatible') is None for k in COMPATIBILITY)],parcel_followup=[dict(id=p['id'],parcel_ids=p.get('parcel_ids',''),stage=p.get('parcel_stage','not-started'),lookup=p.get('parcel_lookup_url',''),priority=any(p.get(k+'_lead') for k in COMPATIBILITY)) for p in sorted(d['properties'],key=lambda p:not any(p.get(k+'_lead') for k in COMPATIBILITY)) if p.get('parcel_stage')!='district-confirmed'],full_research_complete=complete)

def stamp(v):
    t=dt.datetime.fromisoformat(v.replace('Z','+00:00'))
    require(t.tzinfo is not None,'Timestamp requires timezone'); return t
def require(ok,msg):
    if not ok: raise ValueError(msg)
def url(v):
    require(isinstance(v,str) and not any(c.isspace() or c in "'\"<>"+chr(96) for c in v),'Unsafe URL')
    u=urlsplit(v); require(u.scheme=='https' and u.hostname and not u.username and not u.password,'HTTPS source required')
def write(p,v):
    p.parent.mkdir(parents=True,exist_ok=True); p.write_text(json.dumps(v,indent=2,ensure_ascii=False,allow_nan=False)+'\n',encoding='utf-8')
def query():
    q=read(QUERY); ids=[s['id'] for s in q['strategies']]
    require(q['schema_version']==1 and ids and len(ids)==len(set(ids)) and 0<q['freshness_hours']<=24,'Invalid query'); return q
def database(): return read(DB)
def plan():
    q=query(); d=database(); return dict(protocol_version=1,query=q,query_hash=digest(q),prior_database_hash=digest(d),existing_properties=d['properties'],requested_at=now().isoformat())
def validate(r,q,prior=None):
    require(r['protocol_version']==1 and r['query_hash']==digest(q),'Query mismatch')
    start,end=stamp(r['started_at']),stamp(r['completed_at'])
    require(start<=end<=now()+dt.timedelta(minutes=5) and now()-start<=dt.timedelta(hours=q['freshness_hours']),'Stale or invalid run')
    require(sorted(s['id'] for s in r['strategies'])==sorted(s['id'] for s in q['strategies']),'Missing or duplicate strategy')
    for s in r['strategies']:
        require(s['outcome'] in ('completed','no_results') and s['summary'].strip() and isinstance(s['sources'],list) and s['sources'],'Incomplete strategy')
        for u in s['sources']: url(u)
    ids=[]; urls=[]
    prior_by_id={p['id']:p for p in prior['properties']} if prior is not None else {}
    for p in r['properties']:
        for k in FIELDS:
            require(k in p,'Missing '+k)
            if k not in ('acres','price'): require(isinstance(p[k],str) and 0<len(p[k].strip())<=4000,'Invalid '+k)
        require(re.fullmatch('[a-z0-9][a-z0-9-]{0,79}',p['id']) is not None,'Invalid ID')
        require(p['status'] in ('active','pending','history','unknown','sold','withdrawn') and p['type'] in ('strict','rivercreek','creeks','fallback'),'Invalid status/type')
        require(type(p['acres']) in (int,float) and math.isfinite(p['acres']) and p['acres']>0,'Invalid acres')
        require(p['price'] is None or type(p['price']) in (int,float) and math.isfinite(p['price']) and p['price']>=0,'Invalid price')
        if any(k in p for k in ('lat','lon','location_precision','location_source')):
            require(type(p.get('lat')) in (int,float) and math.isfinite(p['lat']) and abs(p['lat'])<=85 and type(p.get('lon')) in (int,float) and math.isfinite(p['lon']) and abs(p['lon'])<=180,'Invalid geographic coordinate')
            require(p.get('location_precision') in ('parcel','locality'),'Location precision required')
            url(p.get('location_source'))
        for k in ('x','y'):
            if k in p: require(type(p[k]) in (int,float) and math.isfinite(p[k]),'Invalid coordinate')
        url(p['url'])
        if p.get('extra'): url(p['extra'])
        checked=stamp(p['checked_at'])
        require(fresh_observation(p,now()) and checked<=end,'Property not checked on current Michigan day')
        if checked<start and prior is not None:
            old=prior_by_id.get(p['id'])
            require(old is not None and listing_part(old)==listing_part(p),'Same-day reuse must preserve prior listing observation unchanged')
            if any(old.get(k)!=p.get(k) for k in LEGAL_FIELDS):
                require(start<=stamp(p['zoning_checked_at'])<=end,'Changed zoning requires a new zoning observation in run')
            if any(old.get(k)!=p.get(k) for k in PARCEL_FIELDS):
                require(start<=stamp(p['parcel_reviewed_at'])<=end,'Changed parcel research requires new observation in run')
        require(isinstance(p['verification_sources'],list) and p['verification_sources'],'No evidence')
        for s in p['verification_sources']: url(s['url']); require(s['finding'].strip(),'Empty finding')
        validate_tags(p)
        validate_legal(p,required=True)
        ids.append(p['id']); urls.append(p['url'])
    require(len(ids)==len(set(ids)) and len(urls)==len(set(urls)),'Duplicate property')
    if prior is not None:
        require(r['prior_database_hash']==digest(prior),'Prior database changed')
        require({p['id'] for p in prior['properties']}<=set(ids),'Known property omitted')
def materialize(r): return dict(schema_version=1,query_hash=r['query_hash'],run=r,properties=r['properties'])
SITE_TYPES=set('farm orchard livestock nursery homestead energy woodland habitat restoration raw'.split())
FEATURES=set('house barn fields fruit pasture well septic solar greenhouse retail pond irrigation'.split())
FLOW_CLASSES=set('river perennial-claim creek-unknown seasonal pond-only undocumented'.split())
LEGAL_FIELDS=set('zoning_type zoning_text zoning_evidence zoning_source zoning_checked_at zoning_jurisdiction zoning_authority_url zoning_secondary_url zoning_note ecovillage_compatible tiny_home_compatible multi_dwelling_compatible ecovillage_lead tiny_home_lead multi_dwelling_lead'.split())
PARCEL_FIELDS=set('parcel_ids parcel_stage parcel_id_source parcel_lookup_url parcel_rule_url parcel_reviewed_at parcel_findings'.split())
ZONING_TYPES=set('agricultural agricultural-residential residential rural-residential multifamily commercial mixed-use industrial recreational conservation unzoned-reported district-code other unknown'.split())
COMPATIBILITY=('ecovillage','tiny_home','multi_dwelling')
def validate_parcel(p):
    if not any(k in p for k in PARCEL_FIELDS): return
    require(PARCEL_FIELDS<=p.keys(),'Incomplete parcel research')
    for k in PARCEL_FIELDS:
        require(isinstance(p[k],str) and len(p[k])<=3000,'Invalid '+k)
    require(p['parcel_stage'] in ('not-started','legal-description','id-reported','jurisdiction-confirmed','official-parcel-match','district-confirmed'),'Invalid parcel stage')
    url(p['parcel_lookup_url'])
    for k in ('parcel_id_source','parcel_rule_url'):
        if p[k]: url(p[k])
    if p['parcel_stage']!='not-started':
        stamp(p['parcel_reviewed_at'])
        require(p['parcel_id_source'] and p['parcel_findings'].strip(),'Parcel research needs evidence')
    if p['parcel_stage'] in ('id-reported','jurisdiction-confirmed','official-parcel-match','district-confirmed'):
        require(p['parcel_ids'].strip(),'Parcel identifier required')
    if p['parcel_stage']=='district-confirmed':
        require(p['parcel_rule_url'] and p['zoning_evidence']=='official-parcel','District requires official evidence')
def validate_legal(p, required=False):
    validate_parcel(p)
    if not required and not any(k in p for k in LEGAL_FIELDS): return
    require(LEGAL_FIELDS<=p.keys(),'Incomplete zoning record')
    require(p['zoning_type'] in ZONING_TYPES,'Invalid zoning type')
    require(p['zoning_evidence'] in ('listing','not-disclosed','inaccessible','conflict','official-parcel'),'Invalid zoning evidence')
    for k in ('zoning_text','zoning_jurisdiction','zoning_note'):
        require(isinstance(p[k],str) and len(p[k])<=2000,'Invalid '+k)
    require(p['zoning_text'].strip() and p['zoning_note'].strip(),'Zoning description and findings required')
    for k in ('zoning_source','zoning_authority_url'): url(p[k])
    if p['zoning_secondary_url']: url(p['zoning_secondary_url'])
    stamp(p['zoning_checked_at'])
    for k in COMPATIBILITY:
        v=p[k+'_compatible']
        require(v is None or type(v) is bool,'Compatibility must be Boolean or null')
        require(type(p[k+'_lead']) is bool,'Lead must be Boolean')
        if v is not None:
            require(p['zoning_evidence']=='official-parcel' and p['zoning_jurisdiction'].strip() and p['zoning_type']!='unknown' and p['zoning_secondary_url'] and p.get('parcel_stage')=='district-confirmed','Determination requires official parcel and use-rule evidence')
def listing_part(p):
    return {k:v for k,v in p.items() if k not in LEGAL_FIELDS and k not in PARCEL_FIELDS}
def validate_tags(p):
    for k,allowed in [('site_types',SITE_TYPES),('features',FEATURES)]:
        if k in p:
            v=p[k]; require(isinstance(v,list) and all(isinstance(x,str) and x in allowed for x in v) and len(v)==len(set(v)),'Invalid '+k)
    if 'flow_class' in p: require(p['flow_class'] in FLOW_CLASSES,'Invalid flow class')
    if 'evidence_level' in p: require(p['evidence_level'] in ('listing','gis','survey','unknown'),'Invalid evidence level')
def render(d):
    rows=[]
    for p in d['properties']:
        validate_tags(p)
        validate_legal(p)
        url(p['url'])
        if p.get('extra'): url(p['extra'])
        rows.append({k:html.escape(v,quote=True) if isinstance(v,str) else v for k,v in p.items() if k in FIELDS or k in ('extra','checked_at','x','y','lat','lon','location_precision','location_source','site_types','features','flow_class','evidence_level') or k in LEGAL_FIELDS or k in PARCEL_FIELDS})
    payload=json.dumps(rows,ensure_ascii=True,separators=(',',':'),allow_nan=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    label=('Partial listing research · '+d['partial_research']['observed_at'][:10]+' · full verification outstanding' if d.get('partial_research') else 'Imported research snapshot — refresh required') if not d['run'] else 'Evidence run completed · '+d['run']['completed_at']
    return (ROOT/'templates/atlas.html').read_text(encoding='utf-8').replace('__PROPERTY_DATA__',payload).replace('__SNAPSHOT_LABEL__',html.escape(label))
def build(): (ROOT/'index.html').write_text(render(database()),encoding='utf-8')
def ingest(path):
    r=read(path); validate(r,query(),database()); write(ROOT/'data/runs'/(digest(r)+'.json'),r); write(DB,materialize(r)); build()
def gate(base=None):
    d=database(); r=d['run']; require(r is not None,'Seed only: real research required')
    prior=read(base) if base else None
    same_run=prior is not None and prior.get('run')==r and prior==d
    validate(r,query(),None if same_run else prior); require(d==materialize(r),'Database/report mismatch')
    require(read(ROOT/'data/runs'/(digest(r)+'.json'))==r,'Missing report archive')
    if base:
        require({p['id'] for p in prior['properties']}<={p['id'] for p in d['properties']},'Base property omitted')
        if prior['run'] and not same_run:
            require(stamp(r['completed_at'])>stamp(prior['run']['completed_at']),'New research run required')
    require((ROOT/'index.html').read_text(encoding='utf-8')==render(d),'Regenerate HTML')
    print('PASS: structural evidence validation; human review required')
def main():
    p=argparse.ArgumentParser(); sub=p.add_subparsers(dest='cmd',required=True)
    for k in ('plan','build','review-plan'): sub.add_parser(k)
    sub.add_parser('ingest').add_argument('report'); sub.add_parser('gate').add_argument('--base')
    a=p.parse_args()
    if a.cmd=='plan': print(json.dumps(plan(),indent=2,ensure_ascii=False))
    elif a.cmd=='build': build()
    elif a.cmd=='review-plan': print(json.dumps(review_plan(database()),indent=2,ensure_ascii=False))
    elif a.cmd=='ingest': ingest(a.report)
    else: gate(a.base)
if __name__=='__main__':
    try: main()
    except (ValueError,KeyError,TypeError,OSError) as e: sys.exit('ERROR: '+str(e))
