"""Serve only the MNG site and font assets on this Mac."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,unquote
import sys,webbrowser

ROOT=Path(__file__).resolve().parent
URL='http://127.0.0.1:41763/'
class Site(SimpleHTTPRequestHandler):
    def send_head(self):
        path=unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
        file=(ROOT/path).resolve()
        if file.parent not in (ROOT,ROOT/'vendor',ROOT/'fonts',ROOT/'lessons') or file.suffix not in {
            '.html','.css','.js','.svg','.webp','.png','.jpg','.ttf','.woff2'
        }:
            return self.send_error(404)
        self.path_on_disk=str(file)
        return super().send_head()
    def translate_path(self,path):
        return self.path_on_disk
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def list_directory(self,path):
        return self.send_error(404)

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',41763),Site) as server:
        print('เปิดเว็บ MNG ที่ '+URL+'  กด Control+C เพื่อปิด',flush=True)
        if '--open' in sys.argv:
            webbrowser.open(URL)
        server.serve_forever()
