---
title: "CCNA 04 · Automatización de Redes: RESTCONF, Python Netmiko y Ansible"
order: 8
category: "Cisco CCNA"
description: "Guía práctica de automatización NetOps: arquitecturas Catalyst Center, APIs RESTCONF con JSON/YANG, inventario y playbooks YAML de Ansible y scripting Python con Netmiko."
readTimeMinutes: 35
---

# Manual Técnico: Automatización de Redes (CCNA Dominio 6.0)

## 1. De CLI Manual a Automatización Declarativa

| Tecnología | Protocolo / Puerto | Formato Datos | Modelo |
| :--- | :--- | :--- | :--- |
| **Ansible** | SSH (22) / RESTCONF | YAML (Playbooks) | **Agentless** (Push) |
| **Puppet / Chef** | TCP 8140 / HTTPS | Ruby DSL | Requiere **Agente** (Pull) |
| **Terraform** | HTTPS APIs | HCL (`.tf`) | Declarativo con estado |
| **NETCONF** | SSH (830) | **XML** + YANG | RPC Transaccional |
| **RESTCONF** | HTTPS (443) | **JSON** / XML + YANG | CRUD HTTP (`GET`, `PUT`, `POST`, `PATCH`, `DELETE`) |

---

## 2. Ejemplo Real: Playbook de Ansible para Cisco IOS

```yaml
---
- name: Configurar NTP y Banners en Routers Cisco IOS
  hosts: routers_core
  gather_facts: false
  connection: ansible.netcommon.network_cli
  vars:
    ansible_network_os: cisco.ios.ios

  tasks:
    - name: Aplicar servidor NTP corporativo
      cisco.ios.ios_config:
        lines:
          - ntp server 10.10.99.5 prefer
          - service timestamps log datetime msec

    - name: Verificar interfaces activas
      cisco.ios.ios_command:
        commands:
          - show ip interface brief
      register: intf_output

    - name: Mostrar resultado en consola
      ansible.builtin.debug:
        var: intf_output.stdout_lines
```

---

## 3. Petición RESTCONF con `curl` y Python

```bash
# Consultar todas las interfaces usando modelo estándar IETF YANG en formato JSON
curl -k -u admin:Cisco2026 \
  -H "Accept: application/yang-data+json" \
  https://192.168.99.1/restconf/data/ietf-interfaces:interfaces
```

```python
import requests

url = "https://192.168.99.1/restconf/data/ietf-interfaces:interfaces"
headers = {"Accept": "application/yang-data+json"}
resp = requests.get(url, auth=("admin", "Cisco2026"), headers=headers, verify=False)
print(resp.json())
```
