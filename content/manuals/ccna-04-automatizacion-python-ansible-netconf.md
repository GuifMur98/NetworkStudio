---
title: "CCNA 04 · Automatización de Redes: RESTCONF, Python Netmiko y Ansible"
order: 8
category: "Cisco CCNA"
description: "Guía práctica de automatización NetOps: arquitecturas Catalyst Center, APIs RESTCONF con JSON/YANG, inventario y playbooks YAML de Ansible y scripting Python con Netmiko."
readTimeMinutes: 45
---

# Manual Técnico: Automatización de Redes (CCNA 200-301 v1.1 — Dominio 6.0)

## 1. Propósito Operativo y Evolución hacia NetDevOps

La administración artesanal dispositivo por dispositivo mediante SSH interactivo (*CLI-by-hand*) ya no escala en infraestructuras modernas con cientos de switches de campus, sucursales SD-WAN y clústeres multicloud. Los cambios manuales introducen deriva de configuración (*configuration drift*), errores tipográficos fuera de horario y ventanas de mantenimiento prolongadas sin validación automática previa. El dominio 6 de **CCNA 200-301 v1.1** formaliza este cambio de paradigma evaluando la transición desde redes tradicionales hacia modelos programables basados en controladores, serialización estructurada de datos, automatización declarativa con **Ansible/Terraform**, protocolos modelados (**NETCONF/RESTCONF/YANG**) e integración de **IA predictiva y generativa (AIOps)**.

Este manual disecciona la arquitectura de planos SDN, el funcionamiento interno de modelos YANG sobre NETCONF y RESTCONF, y proporciona implementaciones reales comentadas en Python (`netmiko` + `requests`), Ansible YAML y preparación de routers Cisco IOS-XE.

---

## 2. Arquitectura Basada en Controladores y Ecosistema NetDevOps

En una red clásica, cada equipo ejecuta de forma autónoma su **plano de gestión** (SSH/SNMP), su **plano de control** (OSPF, STP, BGP) y su **plano de datos** (ASICs / CEF). En arquitecturas **SDN (Software-Defined Networking)** —como **Cisco Catalyst Center** (antes DNA Center) en campus o **Cisco Catalyst SD-WAN (Viptela)** en WAN—, el plano de gestión y parte de la orquestación de control se abstraen hacia un **Controlador Centralizado** que actúa como única fuente de verdad (*Single Source of Truth*).

![Arquitectura programable NetDevOps: Netmiko, Ansible, NETCONF y RESTCONF sobre modelos YANG](/illustrations/manuals/ccna-04-automatizacion-python-ansible-netconf.svg)

### Componentes de la Arquitectura Programable
1. **Northbound APIs (Aplicaciones → Controlador):** Interfaces **RESTful (HTTPS + JSON)** expuestas por el controlador hacia scripts Python, portales ITSM (ServiceNow), Terraform o pipelines CI/CD. El ingeniero declara la *intención de negocio* (por ejemplo, *"aislar red IoT con prioridad QoS"*) sin escribir comandos CLI individuales.
2. **Controlador SDN / Orquestador:** Traduce la intención de alto nivel en políticas coherentes, mantiene el inventario topológico global, calcula rutas óptimas o plantillas de cumplimiento y detecta desviaciones en tiempo real.
3. **Southbound APIs (Controlador → Infraestructura):** Protocolos estandarizados o propietarios mediante los cuales el controlador programa los switches y routers: **NETCONF (SSH/830)**, **RESTCONF (HTTPS/443)**, **OpenFlow**, **OpFlex** (Cisco ACI) o **SSH/CLI** para equipos heredados.
4. **Almacén de Configuración y Modelos YANG:** En el propio router o switch IOS-XE, el demonio `confd` / `netconf-yang` expone almacenes de datos estructurados (**running**, **candidate**, **operational**) validados contra esquemas YANG antes de tocar el plano de reenvío.

---

## 3. Comparativa Oficial de Herramientas, Protocolos y Modelos de Datos

| Tecnología | Transporte / Puerto | Formato de Datos | Modelo Operativo | Ventaja Clave en Producción y Examen |
| :--- | :--- | :--- | :--- | :--- |
| **Ansible** | SSH (`22`) / RESTCONF (`443`) | **YAML** (Playbooks + Inventario) | **Agentless** (Push) | No requiere instalar software en el switch/router; ejecución secuencial idempotente |
| **Puppet** | HTTPS (`8140`) | Ruby DSL (*Manifests*) | **Agente** (Pull cada 30 min) | Reconciliación continua contra el estado deseado desde un Puppet Master |
| **Chef** | HTTPS (`443`) | Ruby DSL (*Recipes / Cookbooks*) | **Agente** (Pull) | Alta flexibilidad programática en servidores y plataformas Linux de red |
| **Terraform** | HTTPS APIs | **HCL** (`.tf`) | Declarativo con **State File** | Gestión de ciclo de vida IaC (`plan`/`apply`/`destroy`) en cloud, SDN y firewalls |
| **NETCONF** | SSH (`830`) | **XML** + modelos **YANG** | Transaccional RPC | Soporta almacenes `candidate`/`running`, bloqueo (`lock`), `commit` atómico y `rollback` |
| **RESTCONF** | HTTPS (`443`) | **JSON** o XML + **YANG** | REST CRUD sobre HTTP | Ligero y amigable para aplicaciones web y Python `requests` sin parser XML complejo |
| **Netmiko / Scrapli** | SSH (`22`) | Texto CLI + **TextFSM / Genie** | Imperativo Python | Puente indispensable para automatizar equipos legacy sin APIs RESTCONF/NETCONF |

---

## 4. Deep-Dive: Serialización (JSON, YAML, XML), Modelos YANG y Verbos REST

El problema histórico de automatizar mediante *screen-scraping* de la CLI es que cualquier cambio cosmético en un mensaje de `show` rompe las expresiones regulares. **YANG (Yet Another Next Generation, RFC 7950)** resuelve esto definiendo un contrato tipado estricto —análogo a un esquema SQL— que especifica qué contenedores, listas, hojas (*leaves*), tipos de datos y restricciones existen para un dominio (`ietf-interfaces`, `ietf-routing`, `openconfig-bgp` o modelos nativos de fabricante como `Cisco-IOS-XE-native`).

### Representación Equivalente de una Interfaz en JSON, YAML y XML

```json
{
  "ietf-interfaces:interface": {
    "name": "GigabitEthernet0/0",
    "description": "Uplink Core SW1",
    "enabled": true,
    "ietf-ip:ipv4": {
      "address": [
        {
          "ip": "10.10.1.1",
          "netmask": "255.255.255.252"
        }
      ]
    }
  }
}
```

```yaml
---
ietf-interfaces:interface:
  name: GigabitEthernet0/0
  description: Uplink Core SW1
  enabled: true
  ietf-ip:ipv4:
    address:
      - ip: 10.10.1.1
        netmask: 255.255.255.252
```

### Semántica Exacta de Operaciones CRUD en RESTCONF (RFC 8040)

| Método HTTP | Operación CRUD | Comportamiento sobre el Recurso YANG | Idempotencia |
| :--- | :--- | :--- | :--- |
| **`GET`** | **Read** | Recupera datos de configuración (`/data`) o estado operativo sin alterar el equipo | Sí |
| **`POST`** | **Create** | Crea un nuevo recurso hijo (ej. nueva interfaz loopback o nueva entrada ACL); falla con `409 Conflict` si ya existe | No |
| **`PUT`** | **Create / Replace** | Crea el recurso o **reemplaza íntegramente** todo el objeto enviado (si omites un campo opcional, se borra) | Sí |
| **`PATCH`** | **Update (Parcial)** | Modifica **únicamente** los atributos incluidos en el payload conservando intacto el resto de la configuración | Sí |
| **`DELETE`** | **Delete** | Elimina el recurso destino; devuelve `204 No Content` si tuvo éxito | Sí |

---

## 5. Preparación de Cisco IOS-XE, Consultas RESTCONF y Netmiko / Ansible

### Bloque 1: Habilitación Segura de SSHv2, RESTCONF y NETCONF en Cisco IOS-XE

```cisco
configure terminal
ip domain-name empresa.local
crypto key generate rsa modulus 2048
ip ssh version 2
username netops privilege 15 secret Cisco2026!
!
! Habilitar servidor HTTP/HTTPS con autenticación local para RESTCONF
ip http server
ip http secure-server
ip http authentication local
!
! Activar daemons YANG en plataformas IOS-XE (CSR1000v / Catalyst 8000v / C9300)
restconf
netconf-yang
end
!
show platform software yang-management process
```

Salida esperada de verificación del plano YANG:

```text
Router# show platform software yang-management process
confd            : Running
nesd             : Running
syncfd           : Running
ncsshd           : Running
dmiauthd         : Running
nginx            : Running
ndbmand          : Running
pubd             : Running
```

### Bloque 2: Consulta RESTCONF con `curl` y Modificación Parcial `PATCH` en Python

```bash
# Cabecera Accept obligatoria en RESTCONF para recibir payload YANG en JSON
curl -k -u netops:Cisco2026! \
  -H "Accept: application/yang-data+json" \
  https://192.168.99.1/restconf/data/ietf-interfaces:interfaces
```

```python
import json
import requests
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

BASE_URL = "https://192.168.99.1/restconf/data"
AUTH = ("netops", "Cisco2026!")
HEADERS = {
    "Accept": "application/yang-data+json",
    "Content-Type": "application/yang-data+json",
}

# 1. Lectura estructurada de todas las interfaces (GET)
resp = requests.get(
    f"{BASE_URL}/ietf-interfaces:interfaces",
    auth=AUTH,
    headers=HEADERS,
    verify=False,
    timeout=10,
)
resp.raise_for_status()
for iface in resp.json()["ietf-interfaces:interfaces"]["interface"]:
    print(f"{iface['name']:22s} | enabled={iface.get('enabled')} | desc={iface.get('description', '-')}")

# 2. Actualización quirúrgica de descripción sin sobrescribir la IP (PATCH)
payload = {
    "ietf-interfaces:interface": {
        "name": "Loopback100",
        "description": "Gestion NetDevOps Automatizada",
        "type": "iana-if-type:softwareLoopback",
        "enabled": True,
    }
}
patch_resp = requests.patch(
    f"{BASE_URL}/ietf-interfaces:interfaces/interface=Loopback100",
    auth=AUTH,
    headers=HEADERS,
    data=json.dumps(payload),
    verify=False,
    timeout=10,
)
print("Código PATCH RESTCONF:", patch_resp.status_code)  # 201 Created o 204 No Content
```

### Bloque 3: Playbook Ansible Idempotente y Script Netmiko + TextFSM

```yaml
---
- name: Estandarizar NTP, Logging y Validar Interfaces en Cisco IOS
  hosts: routers_core
  gather_facts: false
  connection: ansible.netcommon.network_cli
  vars:
    ansible_network_os: cisco.ios.ios

  tasks:
    - name: Configurar NTP y timestamps precisos en logs
      cisco.ios.ios_config:
        lines:
          - ntp server 10.10.99.5 prefer
          - service timestamps log datetime msec
        save_when: modified

    - name: Capturar estado de interfaces
      cisco.ios.ios_command:
        commands:
          - show ip interface brief
      register: intf_output

    - name: Mostrar salida estructurada
      ansible.builtin.debug:
        var: intf_output.stdout_lines
```

```python
from netmiko import ConnectHandler

router = {
    "device_type": "cisco_ios",
    "host": "192.168.99.1",
    "username": "netops",
    "password": "Cisco2026!",
}

with ConnectHandler(**router) as conn:
    # use_textfsm=True transforma texto plano en lista de diccionarios Python
    interfaces = conn.send_command("show ip interface brief", use_textfsm=True)
    for item in interfaces:
        print(f"{item['interface']:22s} {item['ip_address']:16s} {item['status']}/{item['proto']}")
```

Salida real de ejecución del script Netmiko:

```text
GigabitEthernet0/0     10.10.1.1        up/up
GigabitEthernet0/1     192.168.99.1     up/up
Loopback100            unassigned       up/up
```

---

## 6. Escenario Práctico: Pipeline Idempotente, Terraform y AIOps (CCNA v1.1)

**Escenario:** Una empresa con 30 sucursales necesita estandarizar servidores NTP, validar que ninguna interfaz troncal tenga errores CRC elevados antes de la ventana y desplegar nuevas VLANs en switches Catalyst sin perder cambios si un paso falla.

1. **Pre-check automatizado con Netmiko/pyATS:** El script recopila `show interfaces` usando TextFSM/Genie y aborta el pipeline si detecta degradación física previa en los uplinks.
2. **Despliegue declarativo con Ansible o NETCONF:** A diferencia de enviar comandos ciegos por SSH, usar módulos nativos (`cisco.ios.ios_vlans` o `ansible.netcommon.netconf_config`) verifica el estado actual y solo aplica diferencias (*idempotencia*). Si se usa **NETCONF**, el cambio se escribe primero en `candidate`, se valida sintaxis YANG y se confirma atómicamente con `<commit/>` (o se revierte con `confirmed-commit` tras 120 segundos si se pierde la conectividad SSH).
3. **Terraform (IaC):** Para recursos en **Cisco Meraki**, **ACI**, **Catalyst Center** o **AWS Transit Gateway**, Terraform emplea archivos `.tf` en **HCL** y mantiene un estado (`terraform.tfstate`) para previsualizar exactamente qué se creará, modificará o destruirá mediante `terraform plan` antes de ejecutar `terraform apply`.
4. **IA Predictiva y Generativa (AIOps en CCNA v1.1):**
   - **IA Predictiva / Machine Learning:** Construye líneas base dinámicas en Catalyst Center para detectar anomalías de latencia DHCP, interferencias RF en Wi-Fi o caídas de *throughput* antes de que el usuario abra un ticket.
   - **IA Generativa (LLM):** Acelera la redacción de playbooks YAML, traducción de ACLs entre fabricantes o resumen de incidentes Syslog, pero **siempre requiere revisión humana y pruebas en laboratorio/staging** antes de tocar producción (*Human-in-the-Loop*).

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Error `406 Not Acceptable` o respuesta XML inesperada en RESTCONF:** Ocurre casi siempre al olvidar la cabecera HTTP `Accept: application/yang-data+json` (y `Content-Type: application/yang-data+json` en peticiones `POST`/`PUT`/`PATCH`).
2. **Usar `PUT` pensando que modifica solo un campo:** `PUT` reemplaza el recurso completo especificado en la URI. Si envías un `PUT` sobre `/interface=GigabitEthernet0/1` cambiando solo la `description` sin incluir la dirección IP previa, **eliminarás la IP de la interfaz** y perderás acceso al router. Usa siempre `PATCH` para modificaciones parciales.
3. **Confundir modelos Pull vs Push en certificación:** **Ansible** es *agentless* y modelo *push* (el nodo de control inicia SSH/HTTPS hacia los routers), mientras que **Puppet** y **Chef** operan típicamente bajo arquitectura de *agente* y modelo *pull* (el equipo consulta periódicamente al servidor maestro).
4. **Fallo silencioso de `netconf-yang` por privilegios insuficientes:** El usuario empleado en RESTCONF o NETCONF debe tener `privilege 15` (o permisos RBAC explícitos sobre los módulos YANG); un usuario nivel 1 podrá autenticar SSH pero recibirá `401 Unauthorized` o `access-denied` en RPCs.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] Distingo claramente entre **Northbound APIs** (REST/JSON hacia aplicaciones) y **Southbound APIs** (NETCONF/RESTCONF/OpenFlow hacia equipos).
- [ ] Domino las diferencias entre **Ansible** (YAML, agentless, push), **Puppet/Chef** (Ruby DSL, agente, pull) y **Terraform** (HCL, state file).
- [ ] Identifico correctamente el puerto y formato de **NETCONF** (SSH `830`, XML) frente a **RESTCONF** (HTTPS `443`, JSON/XML).
- [ ] Aplico correctamente `GET`, `POST`, `PUT` (reemplazo total), `PATCH` (parcial) y `DELETE` con cabecera `application/yang-data+json`.
- [ ] Diferencio **IA Predictiva** (líneas base y detección de anomalías) de **IA Generativa** (síntesis de código y asistencia operativa).
