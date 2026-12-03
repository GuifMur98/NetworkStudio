```bash
sudo mkdir -p /srv/webapp
echo "SELinux Web OK" | sudo tee /srv/webapp/index.html
sudo tee /etc/nginx/sites-available/webapp << 'EOF'
server {
    listen 8282;
    root /srv/webapp;
    index index.html;
}
EOF
sudo ln -sf /etc/nginx/sites-available/webapp /etc/nginx/sites-enabled/webapp
if command -v semanage >/dev/null 2>&1; then
  sudo semanage fcontext -a -t httpd_sys_content_t "/srv/webapp(/.*)?"
  sudo restorecon -Rv /srv/webapp
  sudo semanage port -a -t http_port_t -p tcp 8282 || true
fi
sudo systemctl restart nginx
curl -s http://localhost:8282
```
