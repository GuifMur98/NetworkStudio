---
title: "FortiGate 18 · FortiManager NSE 5: ADOMs, FGFM, Dynamic Objects y Policy Packages"
order: 34
category: "Fortinet FortiGate"
description: "Gestión centralizada empresarial con FortiManager (NSE 5): arquitectura de capas de bases de datos, protocolo FGFM (TCP 541), ADOMs, Global Database, Dynamic Mapping, Policy Packages, Workspace Mode y flujo de instalación."
readTimeMinutes: 50
---

# Manual Técnico: FortiManager (NSE 5) — ADOMs, FGFM, Dynamic Objects y Policy Packages

Cuando una infraestructura crece de un par de firewalls en alta disponibilidad a decenas o cientos de equipos FortiGate distribuidos en sucursales, centros de datos y nubes públicas, administrar políticas de seguridad, rutas SD-WAN, objetos IP y actualizaciones de firmware equipo por equipo resulta insostenible y propenso a errores humanos. **FortiManager (FMG)** constituye el plano de gestión centralizada (*Single Pane of Glass*) de Fortinet y representa uno de los pilares fundamentales de la certificación **NSE 5 / FCP Security Operations & Enterprise**.

Lejos de ser un simple repositorio de respaldos o una interfaz que reenvía clics hacia los firewalls, FortiManager opera como una **base de datos relacional transaccional versionada** que mantiene un modelo lógico completo de cada dispositivo administrado, valida la integridad referencial antes de tocar un solo equipo en producción y compila configuraciones diferenciales mediante el protocolo propietario **FGFM (*FortiGate-FortiManager*)**. Entender la separación exacta entre la *Device Database*, la *ADOM Database* y la *Global Database* es el factor decisivo para evitar sobrescrituras accidentales de políticas o estados de sincronización rotos (`Out of Sync` / `Modified`).

---

## 1. Arquitectura Interna de FortiManager y Capas de Base de Datos

![Arquitectura FortiManager (NSE 5): ADOMs, FGFM TCP 541 y Policy Packages](/illustrations/manuals/fortigate-18-fortimanager-adoms-y-policy-packages.svg)

El motor interno de FortiManager se estructura en capas jerárquicas estrictas que separan la configuración de red específica de cada dispositivo físico de las políticas de seguridad compartidas:

1. **Global Database (Capa Corporativa):** Disponible cuando los **ADOMs (*Administrative Domains*)** están habilitados. Almacena objetos globales (por ejemplo, servidores DNS/RADIUS corporativos, grupos de bloqueo de amenazas) y paquetes de políticas **Header** (reglas forzadas al inicio de la tabla, como bloqueo de listas de IPs maliciosas) y **Footer** (reglas forzadas al final, como denegación explícita con logging corporativo). Estos objetos y reglas se asignan hacia múltiples ADOMs subordinados mediante la operación *Assign*, manteniendo un prefijo o identidad consistente.
2. **ADOM (Dominio Administrativo):** Crea particiones lógicas independientes dentro de FortiManager. Cada ADOM está vinculado a una **versión mayor de FortiOS** específica (por ejemplo, ADOM `PROD-7.4` para FortiOS 7.4 y ADOM `BRANCH-7.2` para FortiOS 7.2) y agrupa dispositivos compatibles. Dentro del ADOM residen dos almacenes críticos:
   - **ADOM Database (Policy & Objects):** Contiene todos los objetos compartidos (direcciones, servicios, perfiles UTM, usuarios, *Dynamic Interfaces*) y los **Policy Packages** (paquetes de políticas IPv4, Proxy, NAT y Security Profiles).
   - **Device Database (Device Manager):** Almacena la configuración a nivel de sistema de cada FortiGate individual (interfaces físicas, VLANs, rutas estáticas, BGP/OSPF, parámetros HA, SNMP, DNS local). Esta base de datos se divide en subsecciones *System* (propia del hardware) y *Policy* (el último estado conocido de políticas sincronizado con el equipo).
3. **Plano de Comunicación FGFM (TCP 541):** Toda comunicación de gestión, descubrimiento, instalación de cambios y recuperación de estado entre FortiManager y los FortiGate administrados ocurre sobre un túnel cifrado SSL/TLS en el puerto **TCP 541**. Cuando un FortiGate se registra detrás de un NAT (por ejemplo, una sucursal con IP dinámica), es el FortiGate quien inicia el socket saliente hacia la IP pública de FortiManager, manteniendo un canal persistente con *keepalives* periódicos.
4. **Servicio Local FortiGuard (FDS Proxy / Distribution Server):** FortiManager puede actuar como servidor local de firmas IPS, Antivirus, Web Filtering y paquetes de firmware (`TCP/UDP 8890`, `HTTPS 443`), reduciendo el ancho de banda WAN en sucursales y permitiendo despliegues en redes *air-gapped* (sin acceso directo a Internet).

---

## 2. El Protocolo FGFM (TCP 541) y Estados de Sincronización

Cuando un administrador ejecuta **Add Device** (con credenciales de administrador) o un FortiGate solicita unirse mediante **Central Management** (`config system central-management`), el demonio `fgfmd` en FortiManager y `fgfmd` en FortiGate ejecutan una negociación mutua TLS autenticada por número de serie y certificado (o *pre-shared key* / autorización manual en la lista de *Unregistered Devices*).

### Ciclo de Estados del Dispositivo en Device Manager

FortiManager rastrea de manera independiente dos indicadores para cada firewall administrado: **Config Status** (estado de la configuración de sistema en Device Manager) y **Policy Package Status** (estado de las reglas aplicadas en el FortiGate frente al paquete asignado en el ADOM).

| Estado en FortiManager | Categoría | Significado Técnico Interno | Acción Correctiva Recomendada |
| :--- | :--- | :--- | :--- |
| **Synchronized** | Config / Policy | El checksum de la configuración en FortiGate coincide exactamente con el último `Revision History` guardado en FortiManager | Ninguna; estado saludable de producción |
| **Modified** | Config / Policy | Un administrador editó la configuración dentro de FortiManager (ADOM DB o Device DB) pero aún no la ha empujado (*Install*) al FortiGate | Ejecutar *Install Wizard* y verificar el *Install Preview* antes de confirmar |
| **Out of Sync** | Config | Alguien modificó la configuración directamente en el FortiGate vía CLI/GUI local, o una restauración de backup alteró el *revision ID* remoto | Inspeccionar *Revision History -> Diff* y decidir entre *Retrieve Config* (aceptar cambio local) o *Install* (sobrescribir con FMG) |
| **Auto-Updated** | Config | FortiManager detectó un cambio local autorizado en el FortiGate y ejecutó automáticamente un *Retrieve* (comportamiento configurable por ADOM) | Revisar el historial de revisiones para auditar qué cambió localmente |
| **Never Installed** | Policy Package | El FortiGate fue importado recientemente o asignado a un nuevo Policy Package que nunca ha sido compilado e instalado en él | Realizar *Import Policy* inicial o ejecutar el primer *Install Policy Package* tras revisar el preview |
| **Conflict** | Config / Policy | Existen cambios simultáneos sin resolver tanto en FortiManager como directamente en el FortiGate | Bloquear cambios locales, comparar diferencias (*View Diff*) y reconciliar manualmente antes de instalar |

---

## 3. Dynamic Objects, Per-Device Mapping y Policy Packages Reutilizables

El verdadero poder de escala de FortiManager radica en evitar crear un *Policy Package* distinto para cada uno de los 200 firewalls de sucursal. Si todas las tiendas minoristas comparten exactamente las mismas reglas de negocio ("POS hacia Datacenter", "Invitados hacia Internet con WebFilter", "Administración hacia SIEM"), pueden compartir **un único Policy Package corporativo** utilizando **Dynamic Mapping**.

### Mecánica de los Dynamic Objects

En lugar de referenciar objetos estáticos o puertos físicos fijos (como `port3` o `192.168.10.0/24`), el Policy Package de la ADOM Database referencia objetos abstractos que se resuelven por dispositivo durante la fase de compilación:

1. **Dynamic Interfaces (Zone / Interface Mapping):** Se define una interfaz normalizada llamada `LAN_TIENDA` o `WAN_PRIMARIA`. En el mapeo por dispositivo (*Per-Device Mapping*), el FortiGate-60F de Madrid mapea `LAN_TIENDA -> internal1` y `WAN_PRIMARIA -> wan1`, mientras que un FortiGate-100F de París mapea `LAN_TIENDA -> port5` y `WAN_PRIMARIA -> port1`. Si un dispositivo no tiene mapeo para una interfaz usada en una regla específica, el compilador puede omitir dicha regla para ese equipo (*Install On*).
2. **Dynamic Addresses y VIPs:** Un objeto de dirección llamado `SUBNET_LOCAL_TIENDA` se declara con *Per-Device Mapping* habilitado. En sucursal 01 se traduce a `10.101.0.0/24`; en sucursal 02 se traduce a `10.102.0.0/24`. Lo mismo aplica para IP Pools de NAT o VIPs de publicación.
3. **Columna `Install On`:** Permite definir dentro de un mismo Policy Package compartido excepciones puntuales (por ejemplo, una regla específica que solo debe compilarse en los firewalls del grupo `HQ-DATACENTER` y no en las sucursales).

### Comparativa: Modos de Gestión de ADOM y Flujo de Concurrencia

| Modo / Característica | Normal Mode (Por Defecto) | Backup Mode (Read-Only) | Workspace Mode (Locking) |
| :--- | :--- | :--- | :--- |
| **Propósito Principal** | Administración activa centralizada de dispositivos y políticas desde FMG | Auditoría, historial de revisiones y backups de FortiGates gestionados localmente | Gobernanza multi-administrador con bloqueo explícito de ADOMs o paquetes |
| **Edición en FortiGate Local** | Desaconsejada (provoca estado *Out of Sync*) | Permitida y esperada (FMG actúa como recolector pasivo) | Bloqueada por buenas prácticas; cambios en FMG requieren *Lock ADOM* |
| **Instalación de Políticas (Push)** | Completa mediante *Install Wizard* | **Deshabilitada** (solo permite ejecución puntual de scripts CLI) | Completa, exigiendo *Save* y *Commit* antes de liberar el bloqueo (*Unlock*) |
| **Flujo de Aprobación** | Directo por usuario con permisos RW | N/A | Compatible con **Workflow Mode** (sesiones de cambio, revisión y aprobación por supervisor) |

---

## 4. El Flujo de Instalación y Validación Interna (Install Wizard)

Cada vez que el administrador ejecuta el **Install Wizard** (*Install Policy Package & Device Settings*), FortiManager ejecuta internamente cinco etapas críticas antes de enviar un solo comando al firewall:

1. **Resolution & Compilation:** Toma el Policy Package del ADOM, resuelve todos los *Dynamic Objects* y *Dynamic Interfaces* para cada FortiGate objetivo, fusiona las reglas *Global Header/Footer* (si existen) y construye la configuración candidata en memoria.
2. **Database Integrity Check:** Verifica que no existan referencias huérfanas, colisiones de IDs, políticas sin dirección válida o perfiles UTM incompatibles con la versión de FortiOS del destino.
3. **Copy to Device Database:** Actualiza la copia de configuración dentro de la *Device Database* local de FortiManager.
4. **Diff Generation (`Install Preview`):** Compara la configuración candidata compilada contra la última revisión sincronizada del FortiGate real y genera el script diferencial exacto en sintaxis CLI FortiOS. **Nunca debe aprobarse una instalación masiva sin revisar el Install Preview** para confirmar que no se están eliminando rutas críticas o interfaces de gestión.
5. **FGFM Push & Commit:** Envía los comandos incrementales por el túnel TCP 541. FortiGate valida la sintaxis en vivo; si un comando falla (por ejemplo, intentar borrar una interfaz aún referenciada por una ruta oculta), FortiGate reporta el error exacto y FortiManager aborta o marca la instalación como fallida, preservando la coherencia mediante *Revision History*.

---

## 5. Configuración CLI Real en FortiManager y FortiGate + Diagnósticos

### Bloque 1: Enrolamiento Seguro en FortiGate y Validación del Túnel FGFM

```cisco
config system central-management
    set type fortimanager
    set fmg "203.0.113.50"
    set fmg-source-ip 10.10.254.2
    set enc-algorithm high
    set include-default-servers disable
    config server-list
        edit 1
            set server-type update rating
            set server-address 203.0.113.50
        next
    end
end
```

Verificación en el FortiGate administrado:

```text
FGT-SUCURSAL-01 # diagnose fdsm central-mgmt-status
Connection status: Up
Registration status: Registered
Serial number of FMG: FMG-VM0000184920
Management IP of FMG: 203.0.113.50
Tunnel protocol: TLSv1.3 (Cipher: TLS_AES_256_GCM_SHA384)
Last keepalive received: 3 seconds ago

FGT-SUCURSAL-01 # get system central-management
type                : fortimanager
fmg                 : "203.0.113.50"
mode                : normal
schedule-config-restore: enable
schedule-script-restore: enable
```

### Bloque 2: Configuración de ADOMs, Workspace Mode y Diagnóstico FGFM en FortiManager CLI

```cisco
config system global
    set adom-status enable
    set adom-mode advanced
    set workspace-mode normal
    set fgd-server-override enable
end

config system admin setting
    set idle_timeout 30
    set webadmin_language english
end
```

Comandos `diagnose` esenciales en FortiManager para depurar dispositivos, tareas bloqueadas y túneles FGFM:

```text
FMG-CORE # diagnose dvm device list
--- There are currently 3 devices/vdoms managed ---
TYPE            OID    SN               HA      IP              NAME              ADOM           FIRMWARE
fmg/fgt         142    FGT60FTK21004811 -       10.10.254.2     FGT-SUCURSAL-01   ADOM-PROD-74   7.4.4 (2662)
fmg/fgt         145    FG100FTK20019932 A-P     10.10.254.10    FGT-HQ-CLUSTER    ADOM-PROD-74   7.4.4 (2662)
  |_ ha member: FG100FTK20019932 (primary)
  |_ ha member: FG100FTK20019988 (secondary)

FMG-CORE # diagnose fgfm session-list
FGFM session list:
 total 2 active sessions
 devid=142 name=FGT-SUCURSAL-01 ip=10.10.254.2:52418 fd=24 state=UP keepalive=20s
 devid=145 name=FGT-HQ-CLUSTER ip=10.10.254.10:49102 fd=29 state=UP keepalive=20s

FMG-CORE # diagnose test deploymanager get-task-status 418
Task 418: Install Policy Package [PKG-SUCURSALES] -> Device [FGT-SUCURSAL-01]
State: Done (100%), Errors: 0, Warnings: 0
```

### Bloque 3: Plantilla CLI (CLI Script / Jinja2) para Estandarizar Interfaces Loopback y BGP en FortiManager

En FortiManager, los *CLI Scripts* ejecutados sobre la **Device Database** (no directamente sobre el *Remote FortiGate* sin pasar por DB) permiten automatizar decenas de equipos manteniendo sincronía completa antes del *Install*:

```text
{# Jinja2 Template en FortiManager Device Manager: BGP-SPOKE-STD #}
config system interface
    edit "Lo-MGMT"
        set vdom "root"
        set ip {{ loopback_ip }} 255.255.255.255
        set type loopback
        set allowaccess ping ssh
    next
end

config router bgp
    set as 65100
    set router-id {{ loopback_ip }}
    config neighbor
        edit "{{ hub_bgp_ip }}"
            set remote-as 65000
            set update-source "Lo-MGMT"
        next
    end
end
```

---

## 6. Escenario Práctico Resuelto: Migración de 45 Sucursales a un Policy Package Unificado

### Contexto Operativo

Una cadena de distribución minorista adquirió 45 tiendas que operaban con FortiGate 60F administrados localmente de forma independiente. Cada tienda tiene una subred LAN diferente (`10.1.<id>.0/24`) y distintos proveedores ISP en `wan1` o `wan2`, pero la dirección de seguridad exige aplicar el mismo estándar corporativo de 18 reglas de firewall, bloqueo IPS y filtrado web corporativo desde FortiManager en un único **ADOM-RETAIL-74**, evitando interrupciones durante el horario comercial.

### Resolución Paso a Paso

1. **Preparación del ADOM y Dynamic Mapping:** En `ADOM-RETAIL-74` se crearon dos *Dynamic Interfaces* (`LAN_TIENDA` y `WAN_INTERNET`) y un objeto *Dynamic Address* llamado `NET_LOCAL_TIENDA` con la opción *Per-Device Mapping* habilitada.
2. **Importación Controlada sin Sobrescritura:** Se agregaron los 45 firewalls mediante el asistente *Add Device* con opción *Discover*. Al finalizar, todos quedaron con estado `Config: Synchronized` y `Policy Package: Never Installed`. Para no perder reglas heredadas críticas durante la transición, se ejecutó *Import Policy* de una tienda piloto hacia un paquete temporal `PKG-LEGACY-PILOTO`, se extrajeron los objetos de negocio necesarios y se construyó el nuevo paquete maestro **`PKG-RETAIL-MASTER`**.
3. **Carga Masiva de Mapeos por Dispositivo y Script Metadata:** Se definieron variables de metadatos por dispositivo (o mediante mapeo dinámico en CSV/API JSON-RPC de FortiManager) vinculando en cada uno de los 45 equipos `LAN_TIENDA -> internal` (o `lan` según el hardware) y `NET_LOCAL_TIENDA -> 10.1.X.0/24`.
4. **Validación Canario con Install Preview:** Se asignó `PKG-RETAIL-MASTER` primero a **dos tiendas piloto** y se ejecutó *Install Wizard -> Install Preview*. Al inspeccionar la salida CLI generada, se detectó que el paquete intentaba eliminar una interfaz IPsec existente (`TUNNEL-DATACENTER`) porque no estaba contemplada como *Dynamic Interface*. Se corrigió el mapeo agregando la zona dinámica `ZONA_IPSEC_HUB`, se volvió a generar el *Install Preview* verificando cero eliminaciones destructivas y se confirmó la instalación.
5. **Despliegue Escalonado por Grupos de Dispositivos:** Tras validar el tráfico real de POS y telefonía en las tiendas piloto durante 24 horas, se asignó el paquete al grupo completo `GRP-TIENDAS-45` programando la instalación en ventanas nocturnas de 15 equipos por lote, logrando un estado final `Synchronized` en toda la flota.

---

## 7. Errores Comunes y Troubleshooting en Producción

1. **Error `Copy failed` o `Unable to assign dynamic object` durante el Install Wizard:**
   - *Síntoma:* La compilación del Policy Package aborta antes de contactar al FortiGate.
   - *Causa raíz:* Una política dentro del paquete compartido referencia un objeto con *Per-Device Mapping* activado que no tiene un mapeo definido para alguno de los FortiGates asignados al paquete, o carece de un valor *Default*.
   - *Solución:* Revisar el log exacto del *Task Monitor* para identificar el nombre del objeto y el dispositivo faltante, y completar su mapeo por dispositivo o asignar la política exclusivamente al grupo aplicable usando la columna `Install On`.
2. **El Install falla a mitad del Push con error de referencia CLI (`command parse error` / `entry is used`):**
   - *Síntoma:* FortiManager reporta `Install failed` en la etapa de envío al FortiGate.
   - *Causa raíz:* Desajuste de versión de FortiOS entre el ADOM (ej. ADOM en 7.2) y el firewall real actualizado manualmente a 7.4, donde cierto comando CLI cambió de sintaxis; o intento de borrar un objeto/interfaz que en el firewall local está referenciado por una configuración fuera del alcance del paquete.
   - *Diagnóstico:* En FortiManager CLI ejecutar `diagnose debug application depmanager 255` y en el FortiGate destino `diagnose debug application fgfmd 255` durante el reintento de instalación para capturar la línea exacta rechazada por el parser de FortiOS.
3. **Bucle de estado `Out of Sync` inmediatamente después de instalar:**
   - *Síntoma:* La instalación termina con éxito (`100%`), pero segundos después el dispositivo vuelve a aparecer como `Out of Sync` o `Modified`.
   - *Causa raíz:* Un proceso automático en el FortiGate (por ejemplo, actualización dinámica de direcciones DDNS, cambio de interfaz DHCP o scripts locales de automatización) modifica la configuración local justo tras la instalación, o existen objetos globales no reasignados.
   - *Solución:* Abrir *Device Manager -> Revision History*, seleccionar las dos últimas revisiones y pulsar **View Diff** para identificar exactamente qué línea de configuración difiere entre FMG y FGT.
4. **Fallo de conexión FGFM tras cambiar la IP WAN o activar NAT intermedio:**
   - *Síntoma:* Los dispositivos detrás de NAT aparecen desconectados (`Tunnel Down`) en FortiManager.
   - *Causa raíz:* Si FortiManager intenta iniciar la conexión TCP 541 hacia la IP privada o nateada del FortiGate, el paquete será bloqueado. Debe ser el FortiGate quien inicie el túnel saliente teniendo configurado `set fmg <IP_PUBLICA_FMG>`, y en FortiManager asegurar que el firewall perimetral permita TCP 541 entrante hacia FMG.
5. **Olvidar hacer `Assign` en Global Database tras modificar reglas Header/Footer:**
   - *Síntoma:* Se añadió una regla de bloqueo de emergencia en *Global Policy Package*, pero los FortiGates de los ADOMs productivos no la están recibiendo al instalar.
   - *Solución:* Modificar la Global Database no propaga cambios automáticamente; es obligatorio ejecutar **Assign** hacia los ADOMs destino y posteriormente ejecutar **Install Policy Package** dentro de cada ADOM hacia los FortiGates.

---

## 8. Checklist de Dominio y Verificación Rápida

- [ ] **Separación de Capas Clara:** Diferenciar qué reside en *Global DB* (objetos/políticas compartidas entre ADOMs), *ADOM DB* (Policy Packages y Dynamic Objects) y *Device DB* (interfaces, enrutamiento, HA y sistema por equipo).
- [ ] **Versión de ADOM Alineada:** Confirmar que la versión del ADOM coincide con el firmware FortiOS de los dispositivos miembros antes de ejecutar upgrades masivos (*Upgrade ADOM* solo después de actualizar todos los FortiGates del ADOM).
- [ ] **Revisión Obligatoria de `Install Preview`:** Nunca aprobar una instalación de políticas en producción sin revisar el diff CLI para descartar eliminación accidental de rutas, VIPs o interfaces de administración.
- [ ] **Dynamic Mapping Completo:** Validar que todas las *Dynamic Interfaces* y *Dynamic Objects* usados en paquetes compartidos posean mapeos explícitos o restricciones `Install On` correctas.
- [ ] **Backups Programados de FortiManager:** Respaldar periódicamente la base de datos completa de FortiManager (`execute backup all-settings`) hacia un servidor SFTP/SCP externo, ya que FMG custodia la fuente única de verdad de toda la flota de firewalls.
