# Automatización Model-Driven: RESTCONF (YANG/JSON) y Ansible Idempotente en IOS-XE

## Objetivos

- Habilitar la interfaz programable **RESTCONF (RFC 8040)** sobre HTTPS (`443`) y autenticación local con privilegio `15` en un router **Cisco Catalyst C8000v (IOS-XE)**.
- Consumir el modelo estándar **YANG `ietf-interfaces`** usando `curl` y cabeceras `application/yang-data+json`.
- Desplegar cambios declarativos e **idempotentes** mediante un **playbook YAML de Ansible** desde el nodo de control Linux `CTRL1`.
- Recursos recomendados en GNS3: **4.5 GB RAM (`cisco-c8000v` + `noble-linux`)**.

## Topología

```text
[ R1-XE (cisco-c8000v) ]                     [ CTRL1 (noble-linux) ]
   GigabitEthernet1  ===========================  eth0
     10.70.0.1/24         RESTCONF (443) + SSH     10.70.0.10/24
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Default Gateway |
| :--- | :--- | :--- | :--- |
| `R1-XE` | `GigabitEthernet1` | `10.70.0.1/24` | — |
| `R1-XE` | `Loopback100` *(vía Ansible)* | `10.100.100.1/32` | — |
| `CTRL1` | `eth0` | `10.70.0.10/24` | `10.70.0.1` |

## Tareas

### Tarea 1 — Habilitar RESTCONF, HTTPS y SSHv2 en `R1-XE`
1. Configura `GigabitEthernet1` con `10.70.0.1 255.255.255.0` y `no shutdown`.
2. Crea el usuario local `netops privilege 15 secret CiscoNetOps26` y habilita SSHv2 (`ip domain-name netops.lab`, `crypto key generate rsa modulus 2048`, `ip ssh version 2`, `transport input ssh`).
3. Habilita los servicios HTTP seguros y el demonio RESTCONF:
   - `ip http secure-server`
   - `ip http authentication local`
   - `restconf`
4. Comprueba los procesos YANG con `show platform software yang-management process`.

### Tarea 2 — Consultar Modelos YANG vía `curl` RESTCONF JSON en `CTRL1`
1. Configura `eth0` en `CTRL1` con `10.70.0.10/24` y verifica conectividad hacia `10.70.0.1`.
2. Ejecuta una petición `GET` con `curl -sk` contra `https://10.70.0.1/restconf/data/ietf-interfaces:interfaces` enviando la cabecera `Accept: application/yang-data+json`.
3. Inspecciona la respuesta JSON verificando `GigabitEthernet1`, su descripción y estado administrativo.

### Tarea 3 — Aplicar Playbook Ansible Idempotente desde `CTRL1`
1. Instala Ansible y la colección `cisco.ios` (o usa el módulo integrado `ansible.builtin.uri` contra RESTCONF + `cisco.ios.ios_l3_interfaces`).
2. Crea un archivo de inventario `inventory.ini` apuntando a `10.70.0.1` y un playbook `config_loopback.yml` que cree/configure `Loopback100` con IP `10.100.100.1/32` y descripción `Creada_via_Ansible`.
3. Ejecuta el playbook dos veces seguidas (`ansible-playbook -i inventory.ini config_loopback.yml`) y comprueba que la segunda corrida reporte `changed=0` (idempotencia).

## Verificación

Ejecuta **Evaluar Laboratorio** tras completar la configuración; el evaluador automático verificará en `R1-XE`:
- `show running-config | include restconf|secure-server` *(50 pts)* — debe confirmar `restconf` e `ip http secure-server`.
- `show ip interface brief` *(50 pts)* — debe confirmar `10.70.0.1` en estado `up`.

## Preguntas de repaso

1. **¿Qué puerto y protocolo de transporte utiliza RESTCONF frente a NETCONF?**
   *RESTCONF utiliza HTTPS (TCP 443) con payloads JSON o XML, mientras que NETCONF opera sobre SSH (TCP 830) exclusivamente con XML.*
2. **¿Para qué sirven las cabeceras `Accept: application/yang-data+json` y `Content-Type: application/yang-data+json` en `curl`?**
   *Indican al servidor RESTCONF en IOS-XE que el cliente solicita la respuesta serializada en JSON conforme al esquema YANG y que el cuerpo enviado en `POST`/`PUT`/`PATCH` también sigue esa codificación.*
3. **¿Qué significa que un playbook de Ansible sea idempotente?**
   *Significa que ejecutarlo múltiples veces produce exactamente el mismo estado final en el router sin duplicar líneas ni provocar cambios innecesarios cuando la configuración deseada ya está presente (`changed=0`).*
