"""Run local browser smoke tests using the preinstalled Chrome runner."""
import functools, http.server, pathlib, shutil, subprocess, tempfile, threading
root=pathlib.Path(__file__).resolve().parents[1]
chrome=shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')
if not chrome: raise SystemExit('Chrome/Chromium is required for browser smoke tests')
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with tempfile.TemporaryDirectory() as profile:
        run=subprocess.run([chrome,'--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--user-data-dir='+profile,'--virtual-time-budget=12000','--dump-dom',f'http://127.0.0.1:{server.server_port}/tests/browser-smoke.html'],capture_output=True,text=True,timeout=60)
    if run.returncode or '<pre id="result">ATLAS_BROWSER_PASS</pre>' not in run.stdout:
        print(run.stdout[-2500:]); print(run.stderr[-2500:]); raise SystemExit('Browser smoke test failed')
    print('Browser smoke test passed (local filters, links, save, PDF download); external map tiles not tested')
finally: server.shutdown()
