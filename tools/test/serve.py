import http.server, sys, socketserver
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=sys.argv[2], **k)
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(s, *a): pass
class T(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True; allow_reuse_address = True
H.extensions_map['.webmanifest'] = 'application/manifest+json'; T(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
