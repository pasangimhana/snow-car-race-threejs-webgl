"""The film at http://localhost:<port>. It also keeps pictures the page sends to /shot/<name>.png in shots/."""
import http.server, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
class S(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_POST(self):
        m = re.fullmatch(r'/shot/([\w.-]+\.(?:png|jpg|json))', self.path); n = int(self.headers.get('Content-Length', 0)); d = self.rfile.read(n)
        if m: open(f'{HERE}/shots/{m[1]}', 'wb').write(d)
        self.send_response(200 if m else 404); self.send_header('Content-Length', '0'); self.end_headers()
    def log_message(self, *a): pass
class Q(http.server.ThreadingHTTPServer): request_queue_size = 256; daemon_threads = True
os.chdir(HERE); os.makedirs('shots', exist_ok=True); Q(('127.0.0.1', int(sys.argv[1])), S).serve_forever()
