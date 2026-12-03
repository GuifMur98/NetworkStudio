### FGT-EDGE
```text
config system interface
    edit "port1"
        set ip 203.0.113.1 255.255.255.0
        set allowaccess ping https ssh
    next
    edit "port2"
        set ip 10.88.5.1 255.255.255.0
        set allowaccess ping
    next
end
config firewall policy
    edit 1
        set name "EXT-TO-DMZ-IPS"
        set srcintf "port1"
        set dstintf "port2"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set utm-status enable
        set ips-sensor "high_security"
        set logtraffic all
    next
end
```
### SENSOR-IDS (Suricata Rule)
```bash
sudo mkdir -p /etc/suricata/rules
echo 'alert tcp any any -> any 23 (msg:"PURPLE LAB TELNET SYN"; flags:S; sid:1000101; rev:1;)' | sudo tee -a /etc/suricata/rules/local.rules
sudo suricata -T
sudo systemctl restart suricata
```
