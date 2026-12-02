# Solución — Servidor Web Nginx/Python HTTPS con TLS Autofirmado y Diagnóstico ss/curl

```bash
# WEB-SRV
openssl req -x509 -nodes -days 365 -newkey rsa:2048   -keyout /tmp/srv.key -out /tmp/srv.crt -subj "/CN=web.lab.local"
python3 -c 'import http.server,ssl; h=http.server.HTTPServer(("0.0.0.0",443),http.server.SimpleHTTPRequestHandler); ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); ctx.load_cert_chain("/tmp/srv.crt","/tmp/srv.key"); h.socket=ctx.wrap_socket(h.socket,server_side=True); h.serve_forever()' &
ss -tulnp | grep 443
```

## Verificación

- En `WEB-SRV`: `ss -tulnp` (espera: `443`)
- En `CLI-HOST`: `curl -skI https://192.168.80.10` (espera: `200 OK`)
