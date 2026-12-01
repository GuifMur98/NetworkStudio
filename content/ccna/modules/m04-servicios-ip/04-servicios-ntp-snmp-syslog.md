---
title: "Gestión de red: NTP, SNMP y Syslog"
order: 4
duration: 45
objectives:
  - "Sincronizar el reloj del hardware de los dispositivos Cisco mediante NTP (Network Time Protocol) y niveles Stratum."
  - "Configurar Syslog para registro de eventos con los 8 niveles de severidad en un servidor centralizado."
  - "Comprender la arquitectura de SNMP (Manager, Agent, MIB, OID, Traps/Informs) y las mejoras de seguridad en SNMPv3."
examTopics: ["4.4", "4.5", "4.6"]
lab: "lab-19-gestion-ntp-snmp-syslog"
quiz:
  - q: "¿Cuál es el nivel de severidad Syslog correspondiente a 'Warning' (Advertencia) en Cisco IOS?"
    options:
      - "Nivel 4"
      - "Nivel 1"
      - "Nivel 6"
      - "Nivel 0"
    answer: 0
    explain: "Los niveles van de 0 a 7. Nivel 4 es Warning. (0=Emergency, 1=Alert, 2=Critical, 3=Error, 4=Warning, 5=Notice, 6=Informational, 7=Debug)."
  - q: "¿Qué versión de SNMP introduce autenticación criptográfica mediante hash (MD5/SHA) y cifrado de paquetes (DES/AES)?"
    options:
      - "SNMPv3"
      - "SNMPv1"
      - "SNMPv2c"
      - "SNMPv4"
    answer: 0
    explain: "SNMPv3 introdujo los niveles de seguridad authNoPriv y authPriv con autenticación SHA y cifrado AES, superando las contraseñas en texto claro (Community Strings) de SNMPv1 y SNMPv2c."
  - q: "¿Qué representa el valor 'Stratum' en el protocolo NTP?"
    options:
      - "La distancia jerárquica en saltos respecto al reloj atómico de referencia primaria (Stratum 0)."
      - "El número de routers conectados a la red."
      - "La velocidad del procesador del router en GHz."
      - "El número de zona horaria UTC del dispositivo."
    answer: 0
    explain: "Stratum indica la distancia jerárquica a la fuente primaria de tiempo: Stratum 0 son relojes atómicos/GPS, Stratum 1 son servidores conectados directamente a Stratum 0, Stratum 2 se sincronizan con Stratum 1, etc."
  - q: "¿Cuál es la diferencia fundamental entre un SNMP Trap y un SNMP Inform?"
    options:
      - "Un Inform requiere acuse de recibo (ACK) por parte del SNMP Manager; un Trap no se confirma (Best-Effort)."
      - "Los Traps usan TCP y los Informs usan UDP."
      - "Los Traps solo envían errores de hardware y los Informs estadísticas de interfaces."
      - "Los Informs son incompatibles con SNMPv3."
    answer: 0
    explain: "Un SNMP Trap se envía sin confirmación (UDP 162 sin ACK). Un SNMP Inform requiere que el Manager responda con un mensaje de confirmación; si no llega, el agente retransmite el evento."
---

## Para qué sirve este tema

La administración profesional de redes empresariales no se realiza iniciando sesión equipo por equipo. Se emplean herramientas de monitorización y observabilidad centralizadas. Para correlacionar incidentes de seguridad y fallas operativas, es obligatorio que todos los switches, routers y firewalls compartan la misma hora exacta mediante **NTP**, envíen sus registros de auditoría a un servidor **Syslog** central y reporten estadísticas de uso mediante **SNMP**.

## 1. NTP (Network Time Protocol - UDP 123)

NTP sincroniza la fecha y hora de todos los dispositivos de la red. Una marca de tiempo (*timestamp*) errónea hace inútil cualquier análisis forense de seguridad.

### Jerarquía de Estratos (Stratum Levels):
- **Stratum 0**: Fuentes de tiempo de altísima precisión no conectadas directamente a la red (Relojes atómicos de cesio, satélites GPS).
- **Stratum 1**: Servidores conectados directamente a fuentes Stratum 0.
- **Stratum 2**: Servidores que sincronizan su hora con servidores Stratum 1 a través de la red IP.
- **Stratum 16**: Dispositivo no sincronizado / reloj no confiable.

```cisco
! Configuración de cliente NTP en Cisco IOS
Router(config)# ntp server 203.0.113.50
Router(config)# clock timezone CST -6 0
Router(config)# service timestamps log datetime msec show-timezone
```

Verificación:
```cisco
Router# show ntp status
Clock is synchronized, stratum 3, reference is 203.0.113.50
Router# show ntp associations
```

## 2. Syslog (Registro del Sistema - UDP 514)

Syslog recopila y almacena mensajes de estado del sistema. Cada mensaje de log de Cisco tiene el formato:
`*Mar 1 00:15:32.120: %LINK-3-UPDOWN: Interface GigabitEthernet0/0/1, changed state to up`

### Los 8 Niveles de Severidad de Syslog (0 al 7):

| Nivel | Nombre | Descripción | Regla Mnemotécnica |
|---|---|---|---|
| **0** | **Emergency** | El sistema es totalmente inutilizable. | **E**very (Emergencia) |
| **1** | **Alert** | Se requiere acción inmediata del operador. | **A**lley (Alerta) |
| **2** | **Critical** | Condición crítica en el hardware o software. | **C**at (Crítico) |
| **3** | **Error** | Condición de error en un proceso o interfaz. | **E**ats (Error) |
| **4** | **Warning** | Condición de advertencia operativa. | **W**et (Warning) |
| **5** | **Notice** | Evento normal pero significativo (ej. interfaz UP). | **N**oodles (Noticia) |
| **6** | **Informational** | Mensaje informativo general de rutina. | **I**n (Información) |
| **7** | **Debugging** | Salida detallada producida por comandos `debug`. | **D**itches (Debug) |

### Configuración de Syslog Remoto:
```cisco
Router(config)# logging host 10.1.1.50
Router(config)# logging trap warnings        ! Envía al servidor niveles 0 a 4
Router(config)# logging source-interface GigabitEthernet0/0/0
```

## 3. SNMP (Simple Network Management Protocol)

SNMP permite a un sistema de gestión (**NMS / SNMP Manager**) supervisar y controlar dispositivos de red (**SNMP Agents**).

- **MIB (Management Information Base)**: Base de datos estructurada jerárquicamente en forma de árbol que almacena variables del equipo (ej. tráfico por interfaz, uso de CPU).
- **OID (Object Identifier)**: Cadena numérica que apunta a una variable concreta (ej. `1.3.6.1.2.1.1.5.0` es el nombre del host).
- **Operaciones**:
  - `GET / GET-NEXT`: El Manager solicita el valor de una variable al Agente (UDP 161).
  - `SET`: El Manager cambia una configuración en el Agente (UDP 161).
  - `TRAP`: El Agente avisa de un evento imprevisto al Manager sin confirmación (UDP 162).
  - `INFORM`: El Agente avisa de un evento y exige acuse de recibo al Manager (UDP 162).

### Versiones de SNMP:
- **SNMPv1 y SNMPv2c**: Inseguras. Usan contraseñas en texto claro (*Community Strings*: `ro` lectura, `rw` escritura).
- **SNMPv3**: Seguridad criptográfica robusta con 3 niveles:
  1. `noAuthNoPriv`: Sin autenticación, sin cifrado.
  2. `authNoPriv`: Autenticación con MD5 o SHA; sin cifrado.
  3. `authPriv`: Autenticación (SHA) y cifrado completo del paquete mediante **AES**.

### Configuración de SNMPv3 en Cisco IOS:
```cisco
! 1. Definir vista MIB permitida
Router(config)# snmp-server view VISTA_TODO iso included

! 2. Crear grupo con nivel authPriv
Router(config)# snmp-server group GRUPO_SEGURO v3 priv read VISTA_TODO

! 3. Crear usuario con hash SHA y cifrado AES
Router(config)# snmp-server user admin_snmp GRUPO_SEGURO v3 auth sha PasswordAuth123 priv aes 128 PasswordPriv456

! 4. Configurar servidor de destino para Informs/Traps
Router(config)# snmp-server host 10.1.1.50 informs version 3 priv admin_snmp
```

## Errores comunes

- **Usar SNMPv1 o SNMPv2c con comunidades por defecto (public/private)**: Permite que cualquier persona con un escáner de red lea toda la configuración de los equipos o cambie parámetros con la comunidad de escritura.
- **Olvidar 'service timestamps log datetime'**: Si no se activa, los logs del router mostrarán solo los segundos transcurridos desde el último encendido (*uptime*) en lugar de la fecha y hora real.

## Checklist antes de avanzar

- [ ] Conozco los niveles de Stratum de NTP (0 al 16).
- [ ] Memorizo los 8 niveles de severidad de Syslog (0 Emergency al 7 Debug).
- [ ] Entiendo los componentes de SNMP: Manager, Agent, MIB, OID, Traps e Informs.
- [ ] Sé por qué SNMPv3 es el único recomendado y cómo opera `authPriv`.
