```bash
# En WEB-SRV
sudo sed -i 's/# server_tokens off;/server_tokens off;/' /etc/nginx/nginx.conf
sudo tee /etc/nginx/conf.d/security-headers.conf << 'EOF'
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
EOF
sudo rm -f /var/www/html/backup-debug.txt
sudo systemctl restart nginx
```
