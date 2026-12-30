"""Local Geo Slope receiver, Python 3.9+."""
import json, time, os, sys, webbrowser, math
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

latest = None
os.chdir(os.path.dirname(os.path.abspath(__file__)))
class Receiver(SimpleHTTPRequestHandler):
    def reply(self, obj, code=200):
        body=json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type','application/json')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path=='/api/latest':
            record=latest
            if record is None:
                return self.reply({})
            stamp,data=record
            return self.reply(dict(id=str(stamp),age=(time.monotonic_ns()-stamp)//1000000,data=data))
        if self.path in ('/','/index.html','/app.js','/ridge.png'):
            return super().do_GET()
        self.send_error(404)

    def do_HEAD(self):
        self.send_error(405)

    def do_POST(self):
        global latest
        if self.path!='/api/packet' or self.headers.get_content_type()!='application/json':
            return self.reply({'error':'POST application/json to /api/packet'},400)
        try:
            size=int(self.headers['Content-Length'])
            if not 0<size<=4096: raise ValueError
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict) or not set('soil rain tilt vibration rssi packet'.split())<=data.keys(): raise ValueError
            if not all(type(n) in (int,float) and math.isfinite(n) for n in data.values()): raise ValueError
            if not 0<=data['soil']<=100 or data['rain']<0 or type(data['packet'])!=int or not 0<=data['packet']<2**53 or abs(data.get('lat',0))>90 or abs(data.get('lon',0))>180: raise ValueError
            latest=time.monotonic_ns(),data
            self.reply({'ok':True})
        except (ValueError,TypeError,OverflowError,RecursionError):
            self.reply({'error':'Invalid packet'},400)

server=ThreadingHTTPServer(('0.0.0.0' if '--lan' in sys.argv else '127.0.0.1',8765),Receiver)
print('Geo Slope running at http://localhost:8765  |  Ctrl+C to stop')
if '--quiet' not in sys.argv: webbrowser.open('http://localhost:8765')
server.serve_forever()
