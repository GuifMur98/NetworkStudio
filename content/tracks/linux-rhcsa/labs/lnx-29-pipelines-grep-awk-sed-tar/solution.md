```bash
awk -F: '$3 >= 1000 {print $1}' /etc/passwd > /tmp/users_uid1000.txt
sudo find /etc -type f -name "*.conf" -size -50k > /tmp/small_confs.txt
sudo tar -cjvf /tmp/ssh-backup.tar.bz2 /etc/ssh
```
