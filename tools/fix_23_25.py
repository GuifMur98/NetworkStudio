from pathlib import Path

# Fix lab-23
p23 = Path("content/ccna/labs/lab-23-seguridad-dhcp-snooping-dai/guide.md")
content23 = p23.read_text(encoding="utf-8")
if "## Direccionamiento" not in content23:
    content23 = content23.replace(
        "## Tareas",
        "## Direccionamiento\n\n| Dispositivo | Interfaz | IP |\n|---|---|---|\n| R1-DHCP | Gi0/0 | 192.168.10.1/24 |\n| PC1 | Eth0 | DHCP |\n| PC2 | Eth0 | DHCP |\n\n## Tareas"
    )
    p23.write_text(content23, encoding="utf-8")
    print("Fixed lab-23")

# Fix lab-25
p25 = Path("content/ccna/labs/lab-25-integrador-vtp-stp-ospf/guide.md")
content25 = p25.read_text(encoding="utf-8")
if "## Direccionamiento" not in content25:
    content25 = content25.replace(
        "## Tareas",
        "## Direccionamiento\n\n| Dispositivo | Interfaz | IP / SVI |\n|---|---|---|\n| CORE-R1 | Gi0/0 | 10.0.0.1/30 |\n| DIST-SW1 | SVI VLAN 99 | 192.168.99.1/24 |\n| DIST-SW2 | SVI VLAN 99 | 192.168.99.2/24 |\n| ACCESS-SW3 | SVI VLAN 99 | 192.168.99.3/24 |\n\n## Tareas"
    )
    p25.write_text(content25, encoding="utf-8")
    print("Fixed lab-25")
