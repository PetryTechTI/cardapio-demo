import http.server
import os
import socketserver

PORT = int(os.environ.get("PORT", "8081"))

class MyHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.svg': 'image/svg+xml',
        '.glb': 'model/gltf-binary',
        '.gltf': 'model/gltf+json',
        '.ico': 'image/x-icon',
        '': 'application/octet-stream',
    }

class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True

with ReusableTCPServer(("", PORT), MyHandler) as httpd:
    print(f"Servidor rodando em http://localhost:{PORT}")
    print(f"Abra o navegador e acesse: http://localhost:{PORT}/index.html")
    httpd.serve_forever()
