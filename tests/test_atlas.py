import copy, datetime as dt, unittest
from unittest.mock import patch
from tools import atlas as a
class Validation(unittest.TestCase):
    def setUp(self):
        self.q=a.query(); self.d=a.database(); t=a.now().isoformat()
        self.r=dict(protocol_version=1,query_hash=a.digest(self.q),prior_database_hash=a.digest(self.d),started_at=t,completed_at=t,strategies=[dict(id=s['id'],outcome='completed',summary='TEST ONLY',sources=['https://example.com']) for s in self.q['strategies']],properties=[dict(p,checked_at=t,check_outcome='checked',verification_sources=[dict(url=p['url'],finding='TEST ONLY')]) for p in self.d['properties']])
    def test_fixture(self): a.validate(self.r,self.q,self.d)
    def test_missing_property(self):
        self.r['properties'].pop()
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_missing_strategy(self):
        self.r['strategies'].pop()
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_stale(self):
        self.r['started_at']=(a.now()-dt.timedelta(hours=25)).isoformat()
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_duplicate(self):
        self.r['properties'].append(copy.deepcopy(self.r['properties'][0]))
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_bad_url(self):
        self.r['properties'][0]['url']='javascript:alert(1)'
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_render(self):
        self.assertEqual((a.ROOT/'index.html').read_text(encoding='utf-8'),a.render(self.d))
    def test_html_injection(self):
        self.d['properties'][0]['name']='</script><img src=x onerror=alert(1)>'
        self.assertNotIn('</script><img',a.render(self.d))
    def test_geo_requires_source(self):
        self.r['properties'][0].update(lat=43,lon=-85,location_precision='parcel')
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_geo_invalid(self):
        self.r['properties'][0].update(lat=91,lon=-85,location_precision='parcel',location_source='https://example.com')
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_public_csp(self):
        page=a.render(self.d)
        self.assertIn("Content-Security-Policy",page)
        self.assertIn("assets/atlas.js",page)
        self.assertNotIn("<script>",page)
        self.assertNotIn("unsafe-eval",page)
    def test_safe_json_script(self):
        self.d['properties'][0]['name']='</script><script>alert(1)</script>'
        self.assertNotIn('</script><script>alert(1)',a.render(self.d))
    def test_invalid_tag(self):
        self.r['properties'][0]['site_types']=['<img>']
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_invalid_flow(self):
        self.r['properties'][0]['flow_class']='guaranteed'
        with self.assertRaises(ValueError): a.validate(self.r,self.q,self.d)
    def test_facets_present(self):
        page=a.render(self.d)
        for ident in ('vision','feature','flow','evidence-filter','view-compact','export-results'):
            self.assertIn('id="'+ident+'"',page)
    def test_compact_browser(self):
        page=a.render(self.d)
        for ident in ('advanced-filters','cards','map','workspace-panel','snapshot-status'):
            self.assertIn('id="'+ident+'"',page)
        self.assertIn('class="browse-grid"',page)
        self.assertNotIn('Find land for a living future.',page)
    def test_same_michigan_day_reuse(self):
        t=dt.datetime(2026,12,13,23,50,tzinfo=dt.timezone.utc)
        p=copy.deepcopy(self.d['properties'][0])
        p['checked_at']='2026-12-13T05:01:00+00:00'
        self.assertTrue(a.fresh_observation(p,t))
        self.assertFalse(a.fresh_observation(p,dt.datetime(2026,12,14,5,0,tzinfo=dt.timezone.utc)))
        p['verification_sources']=[]
        self.assertFalse(a.fresh_observation(p,t))
    def test_same_day_reuse_cannot_change_record(self):
        instant=dt.datetime(2026,12,13,22,0,tzinfo=dt.timezone.utc)
        prior=copy.deepcopy(self.d)
        for p in prior['properties']:
            p['checked_at']='2026-12-13T21:00:00+00:00'
        r=copy.deepcopy(self.r)
        r.update(started_at='2026-12-13T21:30:00+00:00',completed_at='2026-12-13T21:45:00+00:00',prior_database_hash=a.digest(prior),properties=copy.deepcopy(prior['properties']))
        with patch.object(a,'now',return_value=instant):
            a.validate(r,self.q,prior)
            r['properties'][0]['price']=123
            with self.assertRaises(ValueError): a.validate(r,self.q,prior)
    def test_review_plan_stale_and_future(self):
        instant=dt.datetime(2026,12,13,22,0,tzinfo=dt.timezone.utc)
        p=copy.deepcopy(self.d['properties'][0])
        p['checked_at']='2026-12-12T22:00:00+00:00'
        self.assertEqual(a.review_plan({'properties':[p]},instant)['due'][0]['id'],p['id'])
        p['checked_at']='2026-12-14T01:00:00+00:00'
        self.assertFalse(a.fresh_observation(p,instant))
    def test_review_plan_does_not_certify_partial_snapshot(self):
        instant=dt.datetime(2026,12,13,23,0,tzinfo=dt.timezone.utc)
        d=copy.deepcopy(self.d)
        for p in d['properties']: p['checked_at']='2026-12-13T21:00:00+00:00'
        result=a.review_plan(d,instant)
        self.assertEqual(result['reused'],len(self.d['properties']))
        self.assertEqual(result['due'],[])
        self.assertFalse(result['full_research_complete'])
    def test_zoning_fields_and_unknown(self):
        p=copy.deepcopy(self.d['properties'][0])
        a.validate_legal(p,required=True)
        self.assertIsNone(p['ecovillage_compatible'])
        p['ecovillage_compatible']=True
        with self.assertRaises(ValueError): a.validate_legal(p,required=True)
    def test_zoning_boolean_string_rejected(self):
        p=copy.deepcopy(self.d['properties'][0])
        p['tiny_home_compatible']='false'
        with self.assertRaises(ValueError): a.validate_legal(p,required=True)
    def test_zoning_unsafe_url_rejected(self):
        p=copy.deepcopy(self.d['properties'][0])
        p['zoning_source']='javascript:alert(1)'
        with self.assertRaises(ValueError): a.validate_legal(p,required=True)
    def test_zoning_research_complete_coverage(self):
        for p in self.d['properties']: a.validate_legal(p,required=True)
        self.assertEqual(len(a.review_plan(self.d)['zoning_followup']),len(self.d['properties']))
    def test_zoning_controls_present(self):
        page=a.render(self.d)
        for ident in ('zoning-type','zoning-query','eco-compat','tiny-compat','multi-compat'):
            self.assertIn('id="'+ident+'"',page)
    def test_parcel_screen(self):
        for p in self.d['properties']: a.validate_parcel(p)
        p=copy.deepcopy(next(p for p in self.d['properties'] if p['id']=='luther-dover-retreat'))
        self.assertEqual(p['parcel_stage'],'jurisdiction-confirmed')
        self.assertIsNone(p['multi_dwelling_compatible'])
        p['parcel_ids']=''
        with self.assertRaises(ValueError): a.validate_parcel(p)
    def test_parcel_queue(self):
        plan=a.review_plan(self.d)
        self.assertEqual(len(plan['parcel_followup']),len(self.d['properties']))
        self.assertTrue(plan['parcel_followup'][0]['priority'])
    def test_audit_inventory_and_reconciliation(self):
        audit=a.read(a.ROOT/'data/research/2026-12-13-listing-audit.json')
        rows={r['id']:r for r in audit['records']}
        self.assertEqual(len(rows),len(audit['records']))
        self.assertEqual(audit['inventory'],len(rows))
        current={p['id']:p for p in self.d['properties']}
        self.assertLessEqual(set(rows),set(current))
        for ident,r in rows.items():
            p=current[ident]
            # A historical audit must not block later genuine observations or new properties.
            if p.get('checked_at')==r['checked_at']:
                self.assertEqual((r['advertised_price'],r['advertised_acres'],r['advertised_status']),(p['price'],p['acres'],p['status']))
            self.assertTrue(r['source_urls'])
            for u in r['source_urls']: a.url(u)
        self.assertEqual(audit['price_changes'],1)
        self.assertEqual(rows['barryton-truman']['advertised_price'],299900)
if __name__=='__main__': unittest.main()
