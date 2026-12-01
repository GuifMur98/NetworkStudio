#!/usr/bin/env python3
"""
Script de aprovisionamiento de plantillas en GNS3.
Conecta al servidor GNS3 y asegura las plantillas requeridas para CCNA/CCNP/Fortinet/Linux.
"""

import urllib.request
import urllib.error
import json
import base64
import sys
import os
from pathlib import Path

def load_env():
    root = Path(__file__).resolve().parent.parent.parent
    for env_name in ['.env.local', '.env']:
        env_file = root / env_name
        if env_file.exists():
            with open(env_file, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#') and '=' in line:
                        k, v = line.split('=', 1)
                        if k.strip() not in os.environ:
                            os.environ[k.strip()] = v.strip()

load_env()

GNS3_HOST = os.environ.get("GNS3_HOST", "http://localhost:80").rstrip("/")
GNS3_USER = os.environ.get("GNS3_USER", "admin")
GNS3_PASS = os.environ.get("GNS3_PASS", "")

auth_header = "Basic " + base64.b64encode(f"{GNS3_USER}:{GNS3_PASS}".encode()).decode("ascii")

def api_request(path, method="GET", data=None):
    url = f"{GNS3_HOST}/v2{path}"
    headers = {
        "Authorization": auth_header,
        "Content-Type": "application/json"
    }
    body = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            if response.status == 204:
                return {}
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        print(f"[ERROR] HTTP {e.code} en {path}: {err_body}", file=sys.stderr)
        raise

def main():
    print(f"[*] Conectando a GNS3 en {GNS3_HOST}...")
    try:
        ver = api_request("/version")
        print(f"[+] GNS3 Server versión {ver.get('version')} detectado.")
    except Exception as e:
        print(f"[-] No se pudo conectar a GNS3: {e}")
        sys.exit(1)

    # Listar plantillas existentes
    templates = api_request("/templates")
    existing_names = {t["name"]: t for t in templates}
    print(f"[*] Plantillas existentes ({len(templates)}): {list(existing_names.keys())}")

    target_templates = [
        {
            "name": "vios-l3",
            "template_type": "qemu",
            "compute_id": "local",
            "hda_disk_image": "vios-adventerprisek9-m.spa.159-3.m12.qcow2",
            "hda_disk_interface": "virtio",
            "console_type": "telnet",
            "adapter_type": "e1000",
            "ram": 1024,
            "adapters": 4,
            "category": "router",
            "symbol": ":/symbols/router.svg",
            "qemu_path": "/usr/bin/qemu-system-x86_64"
        },
        {
            "name": "vios-l2",
            "template_type": "qemu",
            "compute_id": "local",
            "hda_disk_image": "vios_l2-adventerprisek9-m.ssa.high_iron_20200929.qcow2",
            "hda_disk_interface": "virtio",
            "console_type": "telnet",
            "adapter_type": "e1000",
            "ram": 1024,
            "adapters": 8,
            "category": "switch",
            "symbol": ":/symbols/ethernet_switch.svg",
            "qemu_path": "/usr/bin/qemu-system-x86_64"
        },
        {
            "name": "asav",
            "template_type": "qemu",
            "compute_id": "local",
            "hda_disk_image": "asav9-24-1.qcow2",
            "hda_disk_interface": "virtio",
            "console_type": "telnet",
            "adapter_type": "e1000",
            "ram": 2048,
            "adapters": 4,
            "category": "firewall",
            "symbol": ":/symbols/firewall.svg",
            "qemu_path": "/usr/bin/qemu-system-x86_64"
        },
        {
            "name": "fortigate",
            "template_type": "qemu",
            "compute_id": "local",
            "hda_disk_image": "FGT_VM64_KVM-v7.2.4.F-build1396-FORTINET.out.kvm.qcow2",
            "hda_disk_interface": "virtio",
            "console_type": "telnet",
            "adapter_type": "e1000",
            "ram": 2048,
            "adapters": 4,
            "category": "firewall",
            "symbol": ":/symbols/firewall.svg",
            "qemu_path": "/usr/bin/qemu-system-x86_64"
        },
        {
            "name": "noble-linux",
            "template_type": "qemu",
            "compute_id": "local",
            "hda_disk_image": "noble-server-cloudimg-amd64.img",
            "hda_disk_interface": "virtio",
            "console_type": "telnet",
            "adapter_type": "e1000",
            "ram": 1024,
            "adapters": 1,
            "category": "guest",
            "symbol": ":/symbols/server.svg",
            "qemu_path": "/usr/bin/qemu-system-x86_64"
        }
    ]

    for tpl in target_templates:
        name = tpl["name"]
        if name in existing_names:
            ex = existing_names[name]
            if ex.get("hda_disk_interface") == "none" or ex.get("console_type") != "telnet":
                api_request(f"/templates/{ex['template_id']}", method="PUT", data={
                    "hda_disk_interface": tpl["hda_disk_interface"],
                    "console_type": "telnet",
                })
                print(f"[↻] Plantilla '{name}' reparada (hda_disk_interface=virtio, console_type=telnet).")
            else:
                print(f"[✓] Plantilla '{name}' ya existe y está configurada correctamente.")
        else:
            print(f"[+] Creando plantilla '{name}'...")
            try:
                created = api_request("/templates", method="POST", data=tpl)
                print(f"[✓] Plantilla '{name}' creada con ID {created.get('template_id')}.")
            except Exception as e:
                print(f"[-] Error al crear plantilla '{name}': {e}")

    print("[+] Configuración de plantillas finalizada.")

if __name__ == "__main__":
    main()
