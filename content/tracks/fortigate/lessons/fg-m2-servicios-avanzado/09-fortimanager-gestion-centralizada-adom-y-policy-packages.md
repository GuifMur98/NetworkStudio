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
## Arquitectura del Plano de Gestión Centralizada (FortiManager)
Cuando una organización pasa de gestionar dos firewalls a operar decenas de sedes, editar cada FortiGate por separado introduce errores humanos, inconsistencias de objetos y pérdida de trazabilidad. **FortiManager (FMG)** consolida la administración mediante un **Single Pane of Glass** utilizando el túnel seguro **FGFM (TCP/541)** iniciado bidireccionalmente entre FortiGate y FortiManager.

## ADOMs, Device DB y ADOM DB
1. **Administrative Domains (ADOMs):** Permiten dividir un mismo FortiManager por unidad de negocio, región geográfica, cliente (MSSP) o versión de firmware FortiOS (ej. ADOM 7.2 y ADOM 7.4). Cada ADOM mantiene sus propios objetos (`Address`, `Service`, `VIP`, `Security Profiles`) y **Policy Packages**.
2. **Dos niveles de base de datos:**
   - **Device Layer (Device Manager):** Interfaces físicas/VLAN, rutas estáticas, OSPF/BGP, DNS, NTP y HA específicos de cada hardware o VM.
   - **Policy & Objects Layer (ADOM DB):** Reglas de firewall reutilizables mapeadas a **Dynamic Interfaces** (`wan`, `lan`, `dmz`).

## Comandos clave en FortiGate para Central Management
```text
config system central-management
    set type fortimanager
    set fmg "10.99.0.10"
    set serial-number "FMG-VMTM00000001"
end
config system interface
    edit "port1"
        append allowaccess fgfm
    next
end
```

## Flujo recomendado: Install Preview y Revision History
Antes de empujar cambios en producción, FortiManager genera un **Install Preview** exacto línea por línea de los comandos CLI que aplicará sobre cada FortiGate, guarda revisiones numeradas en el historial para ejecutar **Revert** en un clic y evita cambios manuales (*Policy Drift*).
