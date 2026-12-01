#!/usr/bin/env python3
"""
Aprovisionador de laboratorios en GNS3.
Uso: python tools/gns3/provision.py [lab-slug] [--start] [--stop] [--delete]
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

def get_templates():
    tpls = api_request("/templates")
    return {t["name"].lower(): t for t in tpls}

def provision_lab(lab_slug, auto_start=True):
    root_dir = Path(__file__).resolve().parent.parent.parent
    lab_file = root_dir / "content" / "ccna" / "labs" / lab_slug / "lab.json"
    if not lab_file.exists():
        print(f"[-] No se encontró el archivo de laboratorio: {lab_file}", file=sys.stderr)
        sys.exit(1)

    with open(lab_file, "r", encoding="utf-8") as f:
        lab_data = json.load(f)

    project_name = f"NetworkStudio_{lab_slug}"
    print(f"[*] Aprovisionando laboratorio: {lab_data.get('title')} ({project_name})")

    templates = get_templates()

    # Verificar o crear proyecto
    projects = api_request("/projects")
    existing_project = next((p for p in projects if p["name"] == project_name), None)

    if existing_project:
        project_id = existing_project["project_id"]
        print(f"[i] Proyecto existente encontrado: {project_id}")
        if existing_project["status"] != "opened":
            api_request(f"/projects/{project_id}/open", method="POST")
    else:
        created = api_request("/projects", method="POST", data={"name": project_name})
        project_id = created["project_id"]
        print(f"[+] Proyecto creado: {project_id}")

    # Obtener nodos existentes en el proyecto
    existing_nodes = {n["name"]: n for n in api_request(f"/projects/{project_id}/nodes")}

    node_id_map = {}

    for d in lab_data.get("devices", []):
        d_name = d["name"]
        t_name = d["template"].lower()
        if d_name in existing_nodes:
            print(f"[i] Nodo '{d_name}' ya existe en el proyecto.")
            node_id_map[d_name] = existing_nodes[d_name]["node_id"]
            continue

        tpl = templates.get(t_name)
        if not tpl:
            # Buscar coincidencia parcial (ej. vpcs)
            tpl = next((t for name, t in templates.items() if t_name in name), None)

        if not tpl:
            print(f"[-] Error: Plantilla requerida '{t_name}' no encontrada en GNS3.", file=sys.stderr)
            continue

        print(f"[+] Creando nodo '{d_name}' (Plantilla: {tpl['name']})...")
        node_payload = {
            "name": d_name,
            "x": d.get("x", 0),
            "y": d.get("y", 0),
            "compute_id": "local"
        }
        node_res = api_request(f"/projects/{project_id}/templates/{tpl['template_id']}", method="POST", data=node_payload)
        node_id_map[d_name] = node_res["node_id"]

    # Crear enlaces
    links = lab_data.get("links", [])
    if links:
        print(f"[*] Verificando {len(links)} enlaces...")
        all_nodes = {n["name"]: n for n in api_request(f"/projects/{project_id}/nodes")}
        existing_links = api_request(f"/projects/{project_id}/links")
        for link in links:
            n_a = all_nodes.get(link["a"])
            n_b = all_nodes.get(link["b"])
            if not n_a or not n_b:
                print(f"[-] No se pueden conectar {link['a']} y {link['b']}, nodo no encontrado.")
                continue

            p_a = n_a["ports"][link["aPort"]] if link["aPort"] < len(n_a.get("ports", [])) else {"adapter_number": link["aPort"], "port_number": 0}
            p_b = n_b["ports"][link["bPort"]] if link["bPort"] < len(n_b.get("ports", [])) else {"adapter_number": link["bPort"], "port_number": 0}

            already = any(
                any(x["node_id"] == n_a["node_id"] and x["adapter_number"] == p_a["adapter_number"] and x["port_number"] == p_a["port_number"] for x in lk.get("nodes", []))
                and any(x["node_id"] == n_b["node_id"] and x["adapter_number"] == p_b["adapter_number"] and x["port_number"] == p_b["port_number"] for x in lk.get("nodes", []))
                for lk in existing_links
            )
            if already:
                continue

            link_payload = {
                "nodes": [
                    {"node_id": n_a["node_id"], "adapter_number": p_a["adapter_number"], "port_number": p_a["port_number"]},
                    {"node_id": n_b["node_id"], "adapter_number": p_b["adapter_number"], "port_number": p_b["port_number"]}
                ]
            }
            try:
                api_request(f"/projects/{project_id}/links", method="POST", data=link_payload)
                print(f"[+] Enlace creado: {link['a']}:{link['aPort']} <--> {link['b']}:{link['bPort']}")
            except Exception as e:
                # El enlace puede que ya exista
                pass

    if auto_start:
        print("[*] Iniciando nodos en GNS3...")
        api_request(f"/projects/{project_id}/nodes/start", method="POST")

    # Mostrar consolas
    updated_nodes = api_request(f"/projects/{project_id}/nodes")
    print("\n" + "=" * 50)
    print(f"  Laboratorio '{lab_slug}' listo en GNS3")
    print("=" * 50)
    for n in updated_nodes:
        c_port = n.get("console")
        c_type = n.get("console_type", "telnet")
        host_display = GNS3_HOST.replace("http://", "").replace("https://", "").rstrip("/")
        print(f"  • {n['name']} [{n['status']}] -> Telnet: {host_display}:{c_port} | Web: {GNS3_HOST}/static/web-ui/server/1/project/{project_id}")
    print("=" * 50 + "\n")

    return {
        "project_id": project_id,
        "nodes": updated_nodes
    }

if __name__ == "__main__":
    slug = sys.argv[1] if len(sys.argv) > 1 else "lab-01-configuracion-basica"
    provision_lab(slug)
