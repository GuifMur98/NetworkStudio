# Solución — Auditoría Web: Gobuster, Cabeceras HTTP y Remediación Nginx

## Parte 1: Simulación inicial y enumeración desde KALI-AUD

En `WEB-SRV`, prepara el servicio Nginx y el archivo temporal expuesto:

```bash
sudo systemctl enable --now nginx
echo "debug-token=temp123" | sudo tee /var/www/html/backup-debug.txt
```

Desde `KALI-AUD`, inspecciona cabeceras y enumera rutas ocultas:

```bash
curl -sI http://10.88.1.20
gobuster dir -u http://10.88.1.20 -w /usr/share/wordlists/dirb/common.txt -x txt,bak
```

## Parte 2: Endurecimiento de Nginx en WEB-SRV

```bash
sudo sed -i 's/# server_tokens off;/server_tokens off;/' /etc/nginx/nginx.conf
sudo tee /etc/nginx/conf.d/security-headers.conf << 'EOF'
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
EOF
sudo rm -f /var/www/html/backup-debug.txt
sudo nginx -t
sudo systemctl restart nginx
```

## Explicación técnica y verificación

La enumeración inicial expone dos debilidades frecuentes: la cabecera `Server: nginx/<versión>` que facilita la búsqueda de vulnerabilidades específicas y un archivo residual accesible públicamente (`/backup-debug.txt`). Al habilitar `server_tokens off;` en `/etc/nginx/nginx.conf`, Nginx suprime la versión exacta en respuestas y páginas de error. El archivo `/etc/nginx/conf.d/security-headers.conf` añade `X-Frame-Options "DENY"` (protección contra *Clickjacking*) y `X-Content-Type-Options "nosniff"` (evita interpretación MIME insegura) con el modificador `always` para aplicarlas incluso en respuestas de error. Finalmente, eliminar `backup-debug.txt` y validar con `curl -sI http://10.88.1.20` desde `KALI-AUD` y `grep -rn 'server_tokens off' /etc/nginx/` en `WEB-SRV` confirma la remediación.
