---
title: "Identidad en Políticas: LDAP, RADIUS y FSSO (Active Directory SSO)"
order: 12
duration: 40
objectives:
  - "Integrar directorios LDAP en FortiOS para autenticar usuarios contra grupos organizacionales reales."
  - "Comprender el flujo de Fortinet Single Sign-On (FSSO) mediante DC Agent y Collector Agent sin prompts de login."
  - "Auditar sesiones de usuarios autenticados y aplicar reglas diferenciadas por departamento (Ingeniería vs Invitados)."
examTopics: ["FSSO", "LDAP-Bind", "Identity-Policy"]
lab: "fg-18-fsso-ldap-identity-policy"
quiz:
  - q: "¿Qué ventaja principal aporta FSSO frente a la autenticación activa clásica (Captive Portal / Firewall Auth)?"
    options:
      - "Identifica de forma transparente al usuario ya autenticado en Active Directory mapeando IP <-> Usuario <-> Grupo sin interrumpir su navegador"
      - "Elimina la necesidad de tener reglas de firewall"
      - "Reemplaza las tablas ARP del switch"
      - "Permite omitir contraseñas en Active Directory"
    answer: 0
    explain: "FSSO escucha eventos de inicio de sesión Windows (Kerberos/Event Log) e informa al FortiGate qué usuario ocupa cada IP."
  - q: "¿Qué puerto TCP utiliza por defecto el FSSO Collector Agent para comunicarse con FortiGate?"
    options:
      - "TCP 8000 (Collector Agent -> FortiGate)"
      - "UDP 1812"
      - "TCP 389"
      - "TCP 514"
    answer: 0
    explain: "El Collector Agent escucha al FortiGate por TCP 8000 (y recibe eventos de los DC Agents por UDP 8002)."
  - q: "Al configurar un servidor LDAP en FortiGate (`config user ldap`), ¿qué parámetro define desde qué rama del árbol Active Directory comenzarán las búsquedas?"
    options:
      - "Base Distinguished Name (`dn`, por ejemplo `dc=corp,dc=local`)"
      - "el `cnid` solamente"
      - "el puerto TCP 22"
      - "la política de NAT central"
    answer: 0
    explain: "`set dn` fija la raíz de búsqueda en el directorio X.500/LDAP, mientras `cnid` (ej. `sAMAccountName` o `uid`) identifica el atributo de usuario."
  - q: "¿Qué comando muestra en FortiGate la tabla activa de usuarios autenticados y sus direcciones IP resueltas por FSSO o Firewall Auth?"
    options:
      - "diagnose firewall auth list (y diagnose debug authd fsso list)"
      - "get router info ospf neighbor"
      - "execute traceroute"
      - "diagnose sys ha dump"
    answer: 0
    explain: "`diagnose firewall auth list` lista usuarios activos con su IP, timeout y grupos asignados."
---
## Control Basado en Identidad vs Basado en IP
Las direcciones IP cambian constantemente por DHCP y roaming Wi-Fi. Crear políticas de firewall ligadas exclusivamente a subredes obliga a abrir demasiados puertos a todo el piso. La arquitectura **Identity-Based Policy** vincula **Grupos de Usuarios** (ej. `CN=Admins-TI`, `CN=Contabilidad`) directamente en cada regla junto con los perfiles UTM correspondientes.

## Integración LDAP en FortiOS
Para validar usuarios contra OpenLDAP o Microsoft Active Directory:
```text
config user ldap
    edit "CORP-LDAP"
        set server "192.168.50.10"
        set cnid "uid"
        set dn "dc=networkstudio,dc=local"
        set type regular
        set username "cn=readonly,dc=networkstudio,dc=local"
        set password "<secret>"
    next
end
```
Luego se mapea en `config user group` vinculando el objeto `CORP-LDAP` y el filtro `group-name` exacto (DN completo del grupo).

## Cómo opera FSSO (Single Sign-On)
1. El usuario inicia sesión en su equipo Windows contra el Domain Controller (DC).
2. El **DC Agent** (o **Agentless Polling** vía WinSecLog/WMI) reporta el evento de logon al **FSSO Collector Agent**.
3. El Collector resuelve el grupo AD y envía la tupla `(IP, Usuario, Grupos)` al FortiGate sobre **TCP/8000**.
4. Cuando el paquete llega al firewall, FortiGate ya conoce la identidad sin mostrar portal cautivo y aplica filtros web/aplicación acordes al rol.
