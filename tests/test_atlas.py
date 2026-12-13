import copy, datetime as dt, unittest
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
if __name__=='__main__': unittest.main()
