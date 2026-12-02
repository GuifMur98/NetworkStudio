---
title: "Automatización Práctica con Python Netmiko y RESTCONF sobre GNS3"
order: 5
duration: 50
objectives:
  - "Automatizar auditorías y despliegues seguros multi-equipo mediante SSH usando la librería Python Netmiko."
  - "Diferenciar cuándo emplear SSH/CLI (Netmiko) frente a APIs orientadas a modelos de datos (RESTCONF/NETCONF + YANG)."
  - "Aplicar buenas prácticas idempotentes en scripts NetOps: manejo de excepciones, respaldo running-config y validación post-cambio."
examTopics: ["6.2", "6.3", "6.5", "6.6"]
lab: "lab-35-ssh-tftp-dns-gestion-ios"
quiz:
  - q: "¿Qué ventaja principal aporta Netmiko frente a una conexión Paramiko genérica en Python al automatizar Cisco IOS o FortiGate?"
    options:
      - "Detecta automáticamente prompts (# vs >), maneja paginación ('--More--') y provee send_config_set() adaptado a cada fabricante"
      - "Sustituye al servidor GNS3 en KVM"
      - "Funciona sin SSH ni Telnet"
      - "Traduce automáticamente YANG a tramas Ethernet"
    answer: 0
    explain: "Netmiko abstrae las particularidades CLI de cada sistema operativo simplificando prompts, enable y bloques de configuración."
  - q: "¿Qué formato de respuesta y transporte HTTP estándar utiliza RESTCONF para leer o modificar configuraciones descritas en YANG?"
    options:
      - "HTTPS (TCP 443) con payloads JSON o XML usando verbos GET, POST, PUT, PATCH y DELETE"
      - "Telnet sobre puerto 23 con CSV"
      - "UDP puerto 161 con MIB ASN.1 exclusivamente"
      - "SSH puerto 830 sin soporte HTTP"
    answer: 0
    explain: "NETCONF usa SSH (830) + XML; RESTCONF expone exactamente los mismos modelos YANG vía REST sobre HTTPS (443) soportando JSON."
  - q: "¿Cuál es la diferencia práctica entre PUT y PATCH en una petición RESTCONF?"
    options:
      - "PUT reemplaza/crea el recurso completo; PATCH modifica únicamente los atributos parciales enviados"
      - "PUT es de solo lectura y PATCH borra la tabla de ruteo"
      - "PATCH solo sirve para SNMPv3"
      - "Ambos realizan la misma operación destructiva"
    answer: 0
    explain: "Con PATCH actualizas atributos parciales conservando el resto del objeto; PUT sustituye toda la representación del recurso."
  - q: "¿Qué buena práctica evita dejar equipos inconsistentes al ejecutar scripts NetOps en producción?"
    options:
      - "Backup previo, manejo de excepciones (try/except), validación show posterior y credenciales fuera del código fuente"
      - "Guardar usuario y password en texto claro dentro de Git"
      - "Desactivar siempre los timeouts SSH"
      - "Ejecutar write erase antes de cada script"
    answer: 0
    explain: "Respaldo previo, manejo de errores, variables de entorno para credenciales y post-checks garantizan automatización segura."
---
## Para qué sirve este tema

Configurar 50 switches a mano es lento y propenso a errores humanos. Con **Python + Netmiko** puedes auditar decenas de equipos en segundos usando SSH, mientras **RESTCONF + YANG** habilita automatización 100% estructurada vía API JSON.

## 1. Netmiko vs Ansible vs RESTCONF

| Herramienta | Transporte | Caso Ideal en Redes | Formato de Datos |
| :--- | :--- | :--- | :--- |
| **Netmiko (Python)** | SSH (CLI) / Telnet | Equipos legacy o auditoría/backup rápido | Texto + TextFSM |
| **Ansible** | SSH / HTTPAPI | Orquestación declarativa idempotente | Playbooks YAML / Jinja2 |
| **NETCONF** | SSH Puerto `830` | Transacciones atómicas y rollback | XML + Modelos YANG |
| **RESTCONF** | HTTPS Puerto `443` | Integración web/CI/CD | JSON / XML + YANG |

## 2. Ejemplo Práctico de Auditoría y Backup con Netmiko

```python
import os
from netmiko import ConnectHandler

device = {
    "device_type": "cisco_ios",
    "host": os.environ["LAB_R1_IP"],
    "username": os.environ["NET_USER"],
    "password": os.environ["NET_PASS"],
    "secret": os.environ["NET_ENABLE"],
}

with ConnectHandler(**device) as conn:
    conn.enable()
    running = conn.send_command("show running-config")
    with open("backup-R1.cfg", "w", encoding="utf-8") as f:
        f.write(running)
    print(conn.send_command("show ip ospf neighbor"))
```

## 3. Consulta RESTCONF con cURL / HTTP JSON

```bash
curl -k -u admin:Pass \
  -H "Accept: application/yang-data+json" \
  https://192.168.10.1/restconf/data/ietf-interfaces:interfaces
```

## Errores comunes

- Subir claves SSH o contraseñas en texto plano en el script en lugar de leer `os.environ` o `.env`.
- Lanzar `send_config_set()` sin entrar antes en `conn.enable()`.
- Confundir el puerto de NETCONF (`830`) con el de RESTCONF (`443`).

## Checklist antes de avanzar

- [ ] Distinguir YAML/Playbooks, Python Netmiko y modelos YANG en NETCONF/RESTCONF.
- [ ] Ejecutar copias de respaldo antes de automatizar cambios de topología.
- [ ] Verificar los verbos RESTCONF (`GET`, `POST`, `PUT`, `PATCH`) y cabeceras JSON.
