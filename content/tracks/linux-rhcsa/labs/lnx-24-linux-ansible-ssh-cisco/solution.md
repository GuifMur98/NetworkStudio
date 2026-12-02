# Solución — Automatización NetOps desde Linux hacia Router Cisco vía SSH/Python

```cisco
! R1-CORE
hostname R1-CORE
ip domain-name lab.local
crypto key generate rsa modulus 2048
username admin privilege 15 secret NetOps2026
ip ssh version 2
line vty 0 4
 login local
 transport input ssh
```

## Verificación

- En `R1-CORE`: `show ip ssh` (espera: `SSH Enabled`, `version 2`)
- En `MGMT-LINUX`: `ls -la /tmp/backup-r1.cfg` (espera: `backup-r1.cfg`)
