---
title: "FortiManager (FMG): Gestión Centralizada, ADOMs y Policy Packages"
order: 9
duration: 45
objectives:
  - "Explicar el rol de FortiManager como plano de gestión centralizada (FGFM TCP/541) para flotas de FortiGate."
  - "Segmentar múltiples clientes o regiones mediante Administrative Domains (ADOMs) y Policy Packages compartidos."
  - "Ejecutar flujos seguros de Policy Package Push, revisión de Policy IDs y recuperación ante Policy Drift."
examTopics: ["FMG-ADOM", "FGFM-541", "Policy-Packages"]
lab: "fg-15-fortimanager-adoms-policy-push"
quiz:
  - q: "¿Qué protocolo y puerto TCP utiliza FortiGate para registrarse y recibir configuraciones desde FortiManager?"
    options:
      - "Protocolo propietario FGFM cifrado TLS sobre TCP/541"
      - "SNMPv3 sobre UDP/161 exclusivamente"
      - "TFTP sobre UDP/69"
      - "HTTP plano sobre TCP/80"
    answer: 0
    explain: "FortiGate-FortiManager protocol (FGFM) opera en TCP 541 para túnel de gestión, diffs e instalación de paquetes."
  - q: "¿Para qué sirven los Administrative Domains (ADOMs) dentro de FortiManager?"
    options:
      - "Aislar bases de datos de objetos, políticas y firmware por departamento, cliente MSSP o versión de FortiOS"
      - "Acelerar el hashing IPSec en la ASIC del FortiGate"
      - "Reemplazar el enrutamiento BGP por RIP"
      - "Capturar tráfico RAW como tcpdump"
    answer: 0
    explain: "Los ADOMs crean fronteras administrativas independientes para objetos y paquetes de firewall."
  - q: "¿Qué representa la pestaña Policy & Objects -> Policy Packages respecto al Device Manager en FortiManager?"
    options:
      - "Device Manager gestiona parámetros de sistema/red/interfaces por equipo; Policy Packages gestiona reglas y objetos de seguridad globales instalables en varios FGT"
      - "Device Manager solo muestra la licencia"
      - "Policy Packages reemplaza la tabla de rutas dinámicas OSPF"
      - "No existe relación entre ambos módulos"
    answer: 0
    explain: "FortiManager separa la configuración de dispositivo (Device DB) de las políticas/objetos compartidos (ADOM DB)."
  - q: "Si un administrador cambia una regla localmente en el FortiGate sin pasar por FortiManager, ¿qué estado reporta el Policy Package?"
    options:
      - "Out-of-Sync / Modified, requiriendo Retrieve Config o Re-install para reconciliar el estado"
      - "El FortiGate se apaga inmediatamente"
      - "FortiManager borra el ADOM"
      - "Las sesiones VPN se reinician automáticamente"
    answer: 0
    explain: "Cualquier cambio directo en el FortiGate genera discrepancia de checksum respecto a la BD de FortiManager."
---
## Para qué sirve este tema

Cuando una organización escala de dos firewalls perimetrales a administrar decenas o cientos de FortiGates distribuidos en sucursales, realizar cambios manuales en cada equipo introduce errores humanos, objetos duplicados y pérdida de trazabilidad ante auditorías. **FortiManager (FMG)** consolida la administración de toda la flota desde un único plano de control (*Single Pane of Glass*), aplicando cambios transaccionales con historial de revisiones, validación previa de comandos y plantillas reutilizables mediante el protocolo propietario **FGFM sobre TCP/541**.

## 1. Arquitectura FGFM y Modelo de Doble Base de Datos

La comunicación entre FortiGate y FortiManager opera sobre **FGFM (FortiGate-FortiManager protocol)**, un túnel cifrado con TLS en **TCP/541**. Puede iniciarse desde FortiManager hacia el firewall o viceversa (útil cuando el FortiGate está detrás de NAT o con IP dinámica LTE/DHCP). Para autorizar el enlace, la interfaz de gestión del FortiGate debe habilitar `fgfm` en `allowaccess`, aunque por seguridad suele limitarse a IPs de confianza (`trustedhost`) o viajar sobre una VPN de gestión.

Internamente, FortiManager separa la configuración en dos capas lógicas claramente diferenciadas para permitir que una misma política de seguridad se reutilice en distintos modelos de hardware:

| Capa en FortiManager | Módulo de interfaz | Qué almacena exactamente | Alcance de cambios |
| :--- | :--- | :--- | :--- |
| **Device Layer (Device DB)** | Device Manager | Interfaces físicas/VLAN, rutas estáticas, OSPF/BGP, DNS, NTP, HA y VDOMs | Específico por cada FortiGate o grupo de dispositivos |
| **Policy & Objects Layer (ADOM DB)** | Policy & Objects | Direcciones IP, servicios, VIPs, perfiles UTM y **Policy Packages** | Compartido entre todos los FortiGates dentro del mismo ADOM |
| **Provisioning Templates** | Device Manager -> Templates | Plantillas de sistema (SNMP, syslog, DNS, SD-WAN, IPsec) | Reutilizables masivamente en despliegues *Zero-Touch* |

El puente entre ambas capas son los **Dynamic Mappings** (Dynamic Interfaces y Dynamic Addresses). Por ejemplo, en el Policy Package creas una regla usando la interfaz dinámica `ZONA_WAN`; luego mapeas `ZONA_WAN` a `port1` en los FortiGate-60F de sucursales y a `port10` o `lag0` en los FortiGate-600F del Data Center.

## 2. Administrative Domains (ADOMs) y Workspaces

Los **ADOMs (Administrative Domains)** crean particiones administrativas completamente aisladas dentro de un mismo FortiManager. Su uso responde a tres criterios de arquitectura:

1. **Compatibilidad de firmware:** Todos los FortiGates agrupados en un ADOM deben compartir la misma rama principal de FortiOS (por ejemplo ADOM 7.2 frente a ADOM 7.4), porque la sintaxis de objetos y perfiles UTM varía entre versiones mayores.
2. **Aislamiento multi-tenant (MSSP) o regional:** Un proveedor gestionado crea un ADOM por cada cliente para evitar que los objetos de dirección IP o certificados VPN de una empresa sean visibles para otra.
3. **Control de concurrencia (Workflow / Workspace Mode):** En equipos grandes de ingeniería, activar **Workspace Mode** obliga a bloquear (`Lock`) el ADOM o Policy Package antes de editarlo, evitando que dos administradores sobrescriban cambios simultáneamente.

```text
config system central-management
    set type fortimanager
    set fmg "10.99.0.10"
    set serial-number "FMG-VMTM00000001"
    set include-default-servers disable
end

config system interface
    edit "port1"
        set ip 10.99.0.2 255.255.255.0
        append allowaccess fgfm
    next
end
```

Para validar en tiempo real el registro FGFM desde el CLI del FortiGate se ejecutan los comandos de diagnóstico del túnel de gestión y estado de sincronización:

```text
diagnose fdsm central-mgmt-status
get system central-management
diagnose debug application fgfmd 255
diagnose debug enable
```

## 3. Flujo Seguro de Policy Push y Resolución de Policy Drift

Uno de los mayores riesgos operativos al introducir FortiManager es el **Policy Drift** (deriva de configuración): ocurre cuando un ingeniero entra directamente al FortiGate por SSH/GUI de emergencia y modifica una regla o ruta sin pasar por FMG. Al detectar una diferencia en el checksum de configuración, FortiManager marca el dispositivo como **Out-of-Sync / Modified**.

El ciclo seguro de trabajo en producción sigue cuatro pasos disciplinados:

1. **Import / Retrieve Config:** Al incorporar un FortiGate existente o tras un cambio de emergencia local que deba conservarse, se ejecuta *Retrieve Config* para actualizar la Device DB y sincronizar los objetos en la ADOM DB.
2. **Edición en Policy Packages:** Se modifican reglas, objetos o perfiles UTM en la ADOM DB. Hasta este momento, ningún cambio ha tocado los firewalls en producción.
3. **Install Wizard + Install Preview:** Antes de aplicar, se ejecuta **Install Preview** para revisar línea por línea el script CLI exacto (`config firewall policy ...`) que FortiManager enviará al firewall. Si detecta cambios destructivos en rutas o interfaces de gestión, se cancela antes de provocar un corte.
4. **Revision History y Auto-Rollback:** Cada instalación genera una revisión numerada en el historial del dispositivo. Además, si una instalación accidental cortara el túnel FGFM hacia el propio FortiManager durante más de un temporizador configurable, el FortiGate ejecuta un **auto-rollback** automático al estado previo funcional.

## Errores comunes

- Realizar cambios directos en la GUI/CLI local del FortiGate en entornos gestionados sin ejecutar luego *Retrieve Config*, provocando que el siguiente Policy Push de FortiManager sobrescriba y borre la regla de emergencia.
- Omitir el **Install Preview** antes de pulsar *Install*, aplicando sin advertirlo eliminaciones de objetos o modificaciones en rutas de gestión.
- Mezclar FortiGates con versiones mayores distintas (por ejemplo FortiOS 7.0 y 7.4) dentro del mismo ADOM sin actualizar previamente los firewalls al nivel del ADOM.
- Olvidar definir el *Per-Device Mapping* de una Dynamic Interface recién añadida a un Policy Package, haciendo fallar la fase de validación previa (*Copy/Install Check*).

## Checklist antes de avanzar

- [ ] Explicar el rol del protocolo **FGFM (TCP/541)** y configurar `central-management` en FortiGate.
- [ ] Diferenciar la **Device DB** (red/sistema por equipo) de la **ADOM DB** (políticas y objetos compartidos).
- [ ] Mapear **Dynamic Interfaces** para aplicar un único Policy Package sobre hardware heterogéneo.
- [ ] Ejecutar el flujo completo **Edit -> Install Preview -> Push -> Revision Check** y resolver un estado *Out-of-Sync*.
