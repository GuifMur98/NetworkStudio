```bash
sudo hostnamectl set-hostname node1.lab.example.com
sudo groupadd -g 3500 sysadmins
sudo useradd -m -G sysadmins natasha
sudo useradd -m -G sysadmins harry
sudo mkdir -p /home/shared_ex200
sudo chown :sysadmins /home/shared_ex200
sudo chmod 2770 /home/shared_ex200
echo "23 14 * * * /bin/echo EX200-CRON-OK" | sudo crontab -u natasha -
```
