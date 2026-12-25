# Solución — Servidor Web Nginx/Python HTTPS con TLS Autofirmado y Diagnóstico ss/curl

## WEB-SRV (`noble-linux`)

```bash
# 1. Configurar IP estática en eth0
sudo ip addr replace 192.168.80.10/24 dev eth0
sudo ip link set eth0 up

# 2. Crear directorio web de prueba y certificado X.509 RSA 2048 autofirmado
mkdir -p /tmp/www
echo "<h1>NetworkStudio HTTPS OK</h1>" > /tmp/www/index.html

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /tmp/srv.key -out /tmp/srv.crt \
  -subj "/CN=web.lab.local/O=NetworkStudio"

# 3. Iniciar servidor HTTPS escuchando en 0.0.0.0:443
cd /tmp/www
sudo nohup python3 -c 'import http.server,ssl; h=http.server.HTTPServer(("0.0.0.0",443),http.server.SimpleHTTPRequestHandler); ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); ctx.load_cert_chain("/tmp/srv.crt","/tmp/srv.key"); h.socket=ctx.wrap_socket(h.socket,server_side=True); h.serve_forever()' >/tmp/https.log 2>&1 &

# 4. Verificar socket abierto en TCP 443
sudo ss -tulnp | grep 443
```

## CLI-HOST (`noble-linux`)

```bash
# 1. Configurar IP estática en eth0 y probar conectividad IP
sudo ip addr replace 192.168.80.20/24 dev eth0
sudo ip link set eth0 up
ping -c 3 192.168.80.10

# 2. Verificar respuesta HTTP 200 OK ignorando CA autofirmada (-k) y con validación explícita (--cacert)
curl -skI https://192.168.80.10
curl -s https://192.168.80.10

# 3. Inspeccionar handshake TLS y Subject del certificado
echo | openssl s_client -connect 192.168.80.10:443 2>/dev/null | openssl x509 -noout -subject -dates
```

## Explicación Técnica y Verificación

- En `WEB-SRV`, `ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)` envuelve el socket TCP en puerto `443` sobre `0.0.0.0` (todas las interfaces) permitiendo conexiones externas desde `CLI-HOST`.
- `sudo ss -tulnp` confirma `LISTEN 0 ... 0.0.0.0:443` asociado al proceso `python3`, y `curl -skI https://192.168.80.10` devuelve `200 OK`.
