---
title: "Gestión de configuración: Ansible, Puppet, Chef y control de versiones con Git"
order: 3
duration: 45
objectives:
  - "Diferenciar los modelos de gestión de configuración: Agentless (Ansible) vs Agent-based (Puppet, Chef)."
  - "Comprender la arquitectura y componentes de Ansible: Control Node, Inventario, Playbooks en YAML y módulos."
  - "Dominar los fundamentos de control de versiones con Git (commit, push, pull, branch) para Infraestructura como Código (IaC)."
examTopics: ["6.6", "6.7"]
quiz:
  - q: "¿Cuál es la principal ventaja arquitectónica de Ansible frente a Puppet y Chef en la automatización de redes?"
    options:
      - "Es 'Agentless' (sin agentes): no requiere instalar software en los routers y switches, conectándose vía SSH o APIs nativas."
      - "Utiliza lenguaje Java compilado de alta velocidad."
      - "No requiere dirección IP en los equipos gestionados."
      - "Solo funciona con equipos de la marca Cisco."
    answer: 0
    explain: "Ansible es completamente 'Agentless' (sin agentes instalados en los clientes). El nodo de control se conecta directamente a los routers y switches mediante SSH o APIs HTTPS, eliminando la necesidad de modificar el sistema operativo del switch."
  - q: "¿En qué formato de datos se escriben los archivos de configuración (Playbooks) de Ansible?"
    options:
      - "YAML"
      - "JSON"
      - "XML"
      - "Python binario"
    answer: 0
    explain: "Los Playbooks de Ansible están estructurados en archivos YAML (.yml o .yaml) utilizando indentación de espacios y listas legibles por humanos."
  - q: "¿Cuál de las siguientes herramientas de gestión de configuración utiliza un lenguaje propio (Puppet DSL) y se basa tradicionalmente en un modelo con agente (Puppet Agent) y servidor maestro (Puppet Master)?"
    options:
      - "Puppet"
      - "Ansible"
      - "Postman"
      - "Wireshark"
    answer: 0
    explain: "Puppet utiliza una arquitectura cliente-servidor con agentes instalados en los nodos administrados y declara el estado deseado en archivos denominados Manifests escritos en Puppet DSL (Domain Specific Language)."
  - q: "En el flujo de trabajo de Git, ¿qué comando guarda los cambios preparados en el repositorio local creando un punto de restauración con un mensaje explicativo?"
    options:
      - "git commit -m 'mensaje'"
      - "git push origin main"
      - "git add ."
      - "git clone"
    answer: 0
    explain: "El comando 'git commit' toma los archivos del área de preparación (staging) y los registra formalmente en el historial del repositorio local con un identificador hash SHA-1."
---

## Para qué sirve este tema

Históricamente, los ingenieros de red realizaban copias de seguridad de sus configuraciones copiando archivos de texto a mano en carpetas compartidas o unidades USB. Si un switch fallaba, recuperar su estado era un proceso lento, propenso a errores humanos y sin registro histórico de quién realizó cada cambio.

El paradigma de **Infraestructura como Código (IaC - Infrastructure as Code)** transforma las redes en software: las configuraciones de routers y switches se almacenan como código en repositorios de **Git** y se despliegan automáticamente en cientos de dispositivos en minutos utilizando herramientas de gestión de configuración como **Ansible**, **Puppet** o **Chef**.

## Comparativa de Herramientas de Configuración: Ansible vs Puppet vs Chef

| Característica | Ansible | Puppet | Chef |
|---|---|---|---|
| **Arquitectura de Agente** | **Agentless (Sin agente)**. Se conecta vía SSH o NETCONF/RESTCONF. | **Agent-based (Con agente)** (Puppet Agent instalado en el nodo) o Proxy. | **Agent-based (Con agente)** (Chef Client instalado en el nodo). |
| **Modelo de Comunicación** | **Push (Empuje)**: El nodo de control envía la configuración activamente a los equipos. | **Pull (Tirón)**: El agente instalado en el nodo consulta periódicamente al servidor maestro. | **Pull (Tirón)**: El cliente consulta periódicamente al servidor Chef. |
| **Lenguaje de Configuración** | **YAML** (fácil de leer y aprender). | **Puppet DSL** (lenguaje declarativo propio basado en Ruby). | **Ruby DSL** (código Ruby imperativo). |
| **Nombre de los Archivos** | **Playbooks** | **Manifests** | **Cookbooks / Recipes** |
| **Popularidad en Redes** | **Líder absoluto en redes** debido a que los routers cerrados no permiten instalar agentes externos. | Común en servidores Linux y centros de cómputo. | Común en infraestructura de servidores y nube. |

```text
[ Ansible: Modelo Push sin Agente ]
[ Control Node (Linux) ] ====== SSH / HTTPS ======> [ Cisco Router (Sin software extra) ]
(Envía Playbook YAML)

[ Puppet / Chef: Modelo Pull con Agente ]
[ Servidor Maestro ] <====== Polling periódica ====== [ Servidor Linux con Agente ]
(Almacena Manifests)                                 (El agente descarga su configuración)
```

## Arquitectura de Ansible en Automatización de Redes

Ansible se compone de tres elementos esenciales:

1. **Control Node**: Una máquina Linux o macOS donde está instalado Ansible y Python. (Windows no puede actuar como Control Node nativo, aunque puede usarse WSL).
2. **Inventario (`hosts` o `inventory.ini`)**: Archivo de texto que lista todos los dispositivos gestionados, agrupados por rol o ubicación geográfica:
   ```ini
   [switches_acceso]
   sw1.empresa.com ansible_host=192.168.1.10
   sw2.empresa.com ansible_host=192.168.1.11

   [routers_borde]
   r1.empresa.com ansible_host=203.0.113.1
   ```
3. **Playbooks**: Archivos en formato **YAML** que describen el estado deseado de los equipos mediante una secuencia de tareas organizadas. Cada tarea invoca un **módulo de red** de Cisco (como `cisco.ios.ios_config`, `cisco.ios.ios_command` o `cisco.ios.ios_vlans`).

### Ejemplo de un Playbook de Ansible para Cisco IOS:
```yaml
---
- name: Configurar VLANs corporativas en switches de acceso
  hosts: switches_acceso
  gather_facts: no
  connection: network_cli

  tasks:
    - name: Crear VLAN 10 de Ventas
      cisco.ios.ios_vlans:
        config:
          - vlan_id: 10
            name: VENTAS
            state: active

    - name: Crear VLAN 20 de Ingenieria
      cisco.ios.ios_vlans:
        config:
          - vlan_id: 20
            name: INGENIERIA
            state: active
```

> **Principio de Idempotencia en Ansible**: Si ejecutas este Playbook y la VLAN 10 ya existe con el nombre "VENTAS", Ansible detecta que el switch ya se encuentra en el estado deseado y **no realiza ningún cambio**, reportando `ok` en lugar de `changed`.

## Fundamentos de Control de Versiones con Git

**Git** es el sistema de control de versiones distribuido estándar en la industria. Permite registrar cada modificación en los archivos de configuración, volver a versiones anteriores ante un incidente y trabajar colaborativamente en equipo sin sobreescribir el trabajo ajeno.

```text
[ Directorio de Trabajo ] --( git add )--> [ Área de Preparación (Staging) ] --( git commit )--> [ Repositorio Local (.git) ]
                                                                                                        │
                                                                                                        └──( git push )──> [ Repositorio Remoto (GitHub / GitLab) ]
```

### Comandos de Git Esenciales para el Ingeniero de Redes:

1. `git init`: Inicializa un nuevo repositorio Git local en la carpeta actual.
2. `git clone <URL>`: Descarga una copia completa de un repositorio remoto (de GitHub o GitLab) a la máquina local.
3. `git status`: Muestra qué archivos han sido modificados, agregados o están pendientes de registrarse.
4. `git add <archivo>` (o `git add .`): Mueve los archivos modificados al área de preparación (*Staging Area*).
5. `git commit -m "Mensaje explicativo"`: Guarda de forma permanente una instantánea histórica de los archivos preparados con una descripción clara de los cambios.
6. `git branch <nombre>`: Crea una rama aislada para probar configuraciones sin alterar la rama principal (`main`).
7. `git checkout <rama>` (o `git switch <rama>`): Cambia el espacio de trabajo a la rama especificada.
8. `git merge <rama>`: Fusiona los cambios de una rama probada hacia la rama principal.
9. `git push origin main`: Sube y sincroniza los commits del repositorio local hacia el servidor remoto (GitHub/GitLab).
10. `git pull`: Descarga e integra los últimos cambios del repositorio remoto hacia la máquina local.

## Errores comunes

- **Intentar instalar agentes en routers Cisco cerrados**: Tratar de aplicar Puppet o Chef tradicional a switches o routers de acceso que no tienen sistema operativo Linux abierto. Con routers de red, Ansible es la solución natural por ser completamente *Agentless* sobre SSH.
- **Subir contraseñas o tokens a repositorios públicos de Git**: Hacer `git add` y `git commit` de archivos de inventario o playbooks que contienen contraseñas en texto claro. En Git se deben usar archivos `.gitignore` y herramientas de cifrado como **Ansible Vault** para proteger credenciales sensibles.

## Checklist antes de avanzar

- [ ] Comprendo la diferencia entre herramientas Agentless (Ansible) y Agent-based (Puppet, Chef).
- [ ] Conozco los componentes de Ansible: Control Node, Inventario, Playbooks en YAML y módulos.
- [ ] Entiendo qué significa la propiedad de Idempotencia.
- [ ] Domino el flujo básico de Git: `add`, `commit`, `push`, `pull` y `branch`.
