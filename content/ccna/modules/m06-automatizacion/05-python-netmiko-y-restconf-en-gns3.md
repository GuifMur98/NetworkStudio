---
title: "Automatización Práctica con Python Netmiko y RESTCONF sobre GNS3"
order: 5
duration: 50
objectives:
  - "Automatizar auditorías y despliegues seguros multi-equipo mediante SSH usando la librería Python Netmiko."
  - "Diferenciar cuándo emplear SSH/CLI (Netmiko) frente a APIs orientadas a modelos de datos (RESTCONF/NETCONF + YANG)."
  - "Aplicar buenas prácticas idempotentes en scripts NetOps: manejo de excepciones, respaldo running-config y validación post-cambio."
examTopics: ["6.2", "6.3", "6.5", "6.6"]
lab: "lab-48-python-netmiko-inventario-ios"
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

Configurar manualmente decenas de switches y routers mediante consola es lento, difícil de auditar y propenso a errores humanos por omisión o errores tipográficos. Con **Python y la librería Netmiko** puedes automatizar respaldos, auditorías de estado y cambios masivos sobre SSH en equipos tradicionales, mientras que **RESTCONF y NETCONF sobre modelos YANG** permiten gestionar dispositivos modernos Cisco IOS-XE mediante APIs estructuradas en JSON o XML.

## 1. Netmiko frente a Ansible, NETCONF y RESTCONF

| Herramienta | Transporte | Caso Ideal en Redes | Formato de Datos |
| :--- | :--- | :--- | :--- |
| **Netmiko (Python)** | SSH (CLI) / Telnet | Equipos heredados o auditoría/backup rápido | Texto + TextFSM |
| **Ansible** | SSH / HTTPAPI | Orquestación declarativa idempotente multi-equipo | Playbooks YAML / Jinja2 |
| **NETCONF** | SSH Puerto `830` | Transacciones atómicas, candidato y rollback | XML + Modelos YANG |
| **RESTCONF** | HTTPS Puerto `443` | Integración web, CI/CD y scripts con `requests` | JSON / XML + YANG |

### El rol de los modelos de datos YANG (RFC 7950):
Tanto NETCONF como RESTCONF utilizan **YANG** para definir la estructura exacta (tipos de datos, rangos válidos y jerarquía) de la configuración y el estado operativo de un dispositivo. Existen tres orígenes principales de modelos YANG: modelos estándar del **IETF** (como `ietf-interfaces`), modelos neutrales de consorcio (**OpenConfig**) y modelos nativos de cada fabricante (como `Cisco-IOS-XE-native`).

## 2. Automatización Segura con Python Netmiko y TextFSM

A diferencia de Paramiko (una librería SSH genérica), **Netmiko** reconoce automáticamente los prompts de usuario (`>`) y privilegiado (`#`), desactiva la paginación (`terminal length 0`) y provee métodos específicos como `send_command()`, `send_config_set()` y `save_config()`. Combinado con **TextFSM** (`use_textfsm=True`), convierte salidas de texto plano de `show` en listas de diccionarios Python listas para validar mediante código.

```python
import os
from netmiko import ConnectHandler
from netmiko.exceptions import NetmikoAuthenticationException, NetmikoTimeoutException

devices = [
    {
        "device_type": "cisco_ios",
        "host": os.environ["LAB_R1_IP"],
        "username": os.environ["NET_USER"],
        "password": os.environ["NET_PASS"],
        "secret": os.environ["NET_ENABLE"],
    }
]

for dev in devices:
    try:
        with ConnectHandler(**dev) as conn:
            conn.enable()
            # 1. Respaldo previo antes de aplicar cambios
            running = conn.send_command("show running-config")
            with open(f"backup-{dev['host']}.cfg", "w", encoding="utf-8") as f:
                f.write(running)

            # 2. Aplicar cambio de configuración de forma segura
            cmds = ["interface Loopback99", "description Creada_por_Netmiko", "ip address 10.99.99.1 255.255.255.255"]
            print(conn.send_config_set(cmds))
            conn.save_config()

            # 3. Verificación estructurada post-cambio con TextFSM
            interfaces = conn.send_command("show ip interface brief", use_textfsm=True)
            print(interfaces)
    except (NetmikoTimeoutException, NetmikoAuthenticationException) as err:
        print(f"Fallo de conexión en {dev['host']}: {err}")
```

## 3. Operaciones RESTCONF sobre HTTPS con JSON

En dispositivos Cisco IOS-XE compatibles (como `CSR1000v` o `Catalyst 8000v` en GNS3), una vez habilitado `restconf` e `ip http secure-server`, la API expone los recursos YANG bajo `/restconf/data/` utilizando métodos HTTP estándar:

- **`GET`**: Leer configuración o estado operativo (código esperado `200 OK`).
- **`POST`**: Crear un nuevo recurso en una lista (`201 Created`).
- **`PUT`**: Crear o **reemplazar completamente** el recurso objetivo (`200 OK` o `204 No Content`).
- **`PATCH`**: Modificar **únicamente atributos parciales** sin borrar el resto de parámetros de la interfaz (`204 No Content`).
- **`DELETE`**: Eliminar un recurso configurado (`204 No Content`).

```bash
# Consultar todas las interfaces en formato JSON (GET)
curl -k -u "$NET_USER:$NET_PASS" \
  -H "Accept: application/yang-data+json" \
  https://192.168.10.1/restconf/data/ietf-interfaces:interfaces

# Actualizar solo la descripción de GigabitEthernet2 con PATCH
curl -k -X PATCH -u "$NET_USER:$NET_PASS" \
  -H "Content-Type: application/yang-data+json" \
  -H "Accept: application/yang-data+json" \
  -d '{"ietf-interfaces:interface":{"name":"GigabitEthernet2","description":"Uplink_Automatizado"}}' \
  https://192.168.10.1/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet2
```

## 4. Cisco Catalyst Center, NETCONF y Comparativa con Terraform / Ansible (CCNA 6.1 / 6.4 / 6.7)

En redes campus a gran escala, **Cisco Catalyst Center** (anteriormente DNA Center) actúa como controlador central SDN: traduce políticas de intención (*Intent-Based Networking*) hacia switches, routers y WLCs usando **Southbound APIs** (**NETCONF**, **RESTCONF**, **SSH**, **SNMP**), mientras ofrece **Northbound REST APIs** en HTTPS/JSON para integrar sistemas externos ITSM o scripts Python.

### NETCONF Transaccional (Puerto TCP 830 sobre SSH + XML)
A diferencia de RESTCONF, **NETCONF** mantiene almacenes (*datastores*) diferenciados: `running`, `startup` y `candidate`. Esto permite editar la configuración en `candidate`, validar su integridad contra el esquema YANG, y ejecutar `commit` atómico (o `discard-changes` / `confirmed-commit` con rollback automático si se pierde conectividad con el router tras el cambio).

### Matriz de Selección: Ansible vs Puppet vs Chef vs Terraform
- **Ansible:** Sin agente (*agentless*), usa **YAML** sobre SSH/RESTCONF en modelo *push*. Ideal para cambios rápidos de configuración y verificación en switches/routers Cisco.
- **Puppet y Chef:** Basados en **agente** (pull periódico usando Ruby DSL) para garantizar que miles de servidores/nodos no sufran deriva de configuración (*configuration drift*).
- **Terraform:** Infraestructura como Código (**IaC**) escrita en **HCL** (`.tf`) con archivo de estado (`terraform.tfstate`), orientada a aprovisionar topologías completas en nube pública, SD-WAN y redes definidas por software mediante ciclo `plan` → `apply`.

## Errores comunes

- **Guardar claves SSH o contraseñas en texto claro en el código fuente**: Expone credenciales en repositorios Git; deben leerse siempre desde variables de entorno (`os.environ`) o gestores de secretos.
- **Lanzar `send_config_set()` sin entrar antes en `conn.enable()`**: Si el usuario SSH inicia en modo EXEC usuario (`>`), el router rechazará `configure terminal`.
- **Confundir los puertos y formatos de NETCONF (`830`/XML) con RESTCONF (`443`/JSON o XML)**: Intentar conectar por HTTPS al puerto 830 o enviar JSON plano por NETCONF producirá errores de protocolo.
- **Usar `PUT` cuando se pretendía usar `PATCH`**: Un `PUT` mal construido puede eliminar direcciones IP o descripciones existentes al reemplazar el objeto completo de la interfaz.

## Checklist antes de avanzar

- [ ] Distingo cuándo aplicar Python Netmiko (SSH/CLI + TextFSM), Ansible (YAML) y NETCONF/RESTCONF (modelos YANG).
- [ ] Implemento respaldo previo, manejo de excepciones (`try/except`), variables de entorno y validación post-cambio.
- [ ] Diferencio los puertos y formatos de NETCONF (`830`/SSH/XML) frente a RESTCONF (`443`/HTTPS/JSON).
- [ ] Conozco la diferencia operativa entre los verbos RESTCONF `GET`, `POST`, `PUT`, `PATCH` y `DELETE`.
