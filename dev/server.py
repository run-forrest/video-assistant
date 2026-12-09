"""Read-only local UI preview. Platform operations are simulated by preview.js."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path.split('?')[0] == '/preview':
            html = (ROOT / 'extension/sidepanel/index.html').read_text()
            html = html.replace('href="styles.css"', 'href="/extension/sidepanel/styles.css"')
            html = html.replace('<script type="module" src="app.js"></script>', '<script type="module" src="/dev/preview.js"></script>')
            html = html.replace('<main class="app">', '<main class="app"><p class="notice" data-kind="info">界面预览：发布操作已模拟，不会打开平台页面或上传内容。</p>')
            data = html.encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data)
        else:
            super().do_GET()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8769
ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
