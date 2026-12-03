```bash
sudo loginctl enable-linger ubuntu
mkdir -p ~/web_root ~/.config/systemd/user
echo "Podman Systemd OK" > ~/web_root/index.html
podman run -d --name nginx-rootless -p 8090:80 -v ~/web_root:/usr/share/nginx/html:Z docker.io/library/nginx:alpine
cd ~/.config/systemd/user && podman generate systemd --new --files --name nginx-rootless
systemctl --user daemon-reload
systemctl --user enable --now container-nginx-rootless.service
curl -s http://localhost:8090
```
