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
## Para qué sirve este tema

En redes corporativas con DHCP y movilidad Wi-Fi, las direcciones IP cambian constantemente. Crear políticas ligadas únicamente a subredes otorga permisos excesivos a departamentos enteros y dificulta auditar qué usuario originó cada flujo. La arquitectura de **Identity-Based Policies** en FortiOS 7.x vincula grupos reales de **Active Directory / OpenLDAP** o **RADIUS** directamente en las reglas de firewall, utilizando **FSSO (Fortinet Single Sign-On)** para identificar al usuario de forma transparente sin interrumpir su navegador con portales cautivos.

## 1. Autenticación Activa (LDAP/RADIUS) vs Pasiva (FSSO)

FortiGate distingue dos mecanismos para asociar una IP con la identidad de un usuario y sus grupos:

| Método de identidad | Flujo de autenticación | Experiencia de usuario | Caso de uso óptimo |
| :--- | :--- | :--- | :--- |
| **Activa (LDAP / RADIUS)** | El tráfico dispara un *Captive Portal* o login SSL-VPN pidiendo credenciales | Requiere ingreso manual de usuario y contraseña | SSL-VPN, Wi-Fi de invitados, equipos Linux/BYOD fuera de dominio AD |
| **FSSO con DC Agent** | Un agente en cada Domain Controller captura eventos de logon y avisa al Collector | Totalmente transparente; sin ventanas de login | Redes corporativas Windows unidas a Active Directory |
| **FSSO Agentless Polling** | FortiGate o Collector consultan periódicamente (`WMI` / `WinSecLog`) al DC | Transparente sin instalar software en los DCs | Entornos restringidos donde no se instalan agentes en los DCs |

Para integrar **LDAP / LDAPS** (`config user ldap`) se define `set cnid` (`sAMAccountName` en AD o `uid` en OpenLDAP), `set dn` (Base DN raíz de búsqueda), `set type regular` y una cuenta de consulta de solo lectura. Usar `set secure ldaps` sobre **TCP 636** cifra credenciales y consultas contra el directorio.

```text
config user ldap
    edit "AD_CORP_LDAPS"
        set server "10.10.50.10"
        set cnid "sAMAccountName"
        set dn "dc=networkstudio,dc=local"
        set type regular
        set username "cn=svc_fgt_ldap,ou=Services,dc=networkstudio,dc=local"
        set password LdapBindSecret2026!
        set secure ldaps
        set port 636
    next
end

config user group
    edit "GRP_INGENIERIA"
        set member "AD_CORP_LDAPS"
        config match
            edit 1
                set server-name "AD_CORP_LDAPS"
                set group-name "CN=Ingenieria,OU=Grupos,DC=networkstudio,DC=local"
            next
        end
    next
end
```

## 2. Flujo FSSO (DC Agent + Collector) y Políticas por Identidad

Con **FSSO**, el usuario ya autenticado vía Kerberos en Windows no vuelve a digitar credenciales:

1. **Logon en Windows:** El usuario inicia sesión en su estación (`10.10.10.45`) contra el Domain Controller.
2. **Captura (UDP 8002):** El **DC Agent** reporta el logon al **FSSO Collector Agent** por **UDP/8002**; el Collector resuelve la IP por DNS y verifica vigencia mediante *Workstation Check*.
3. **Sincronización (TCP 8000):** El Collector envía la tupla `(IP, Usuario, Grupos)` filtrada al FortiGate por **TCP/8000**.
4. **Evaluación en Firewall Policy:** FortiGate consulta su tabla FSSO y aplica la política del grupo correspondiente (como `FSSO_INGENIERIA`) junto con su perfil Web Filter o Application Control.

```text
config user fsso
    edit "FSSO_COLLECTOR_01"
        set server "10.10.50.15"
        set port 8000
        set password FssoSharedKey2026!
    next
end

config user group
    edit "FSSO_INGENIERIA"
        set group-type fsso-service
        set member "CN=INGENIERIA,OU=GRUPOS,DC=NETWORKSTUDIO,DC=LOCAL"
    next
end

config firewall policy
    edit 50
        set name "CORP_INGENIERIA_OUT"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "NET_CORP"
        set dstaddr "all"
        set groups "FSSO_INGENIERIA"
        set schedule "always"
        set service "ALL"
        set utm-status enable
        set webfilter-profile "perfil-ingenieria"
        set nat enable
        set logtraffic all
    next
end
```

## 3. Auditoría y Diagnóstico CLI de Identidad

Para probar búsquedas LDAP y verificar la tabla activa de sesiones FSSO sincronizadas desde el Collector:

```text
diagnose test authserver ldap AD_CORP_LDAPS carlos.mendez ClavePrueba
diagnose debug authd fsso server-status
diagnose debug authd fsso list
diagnose firewall auth list
```

Confirma en `diagnose debug authd fsso list` que la IP actual coincida con el usuario y grupo AD esperados, y verifica que los grupos FSSO usen `set group-type fsso-service` (no `firewall`).

## 4. Temporizadores FSSO, Filtrado Avanzado y Servidores Multi-Usuario (TS Agent)

Para mantener sincronizada la tabla de identidades sin falsos positivos en entornos DHCP o servidores compartidos:
- **Workstation Verify Interval (`5 min`) y Dead Entry Timeout (`480 min`):** El Collector valida periódicamente vía WMI / Remote Registry que el usuario sigue conectado; si otro usuario inicia sesión en la misma IP, la sesión anterior se reemplaza al instante.
- **Ignore Users List:** Excluye cuentas de servicio (`SYSTEM`, `svc_*`, cuentas de máquina `$`) para impedir que tareas en segundo plano sobrescriban la identidad del empleado real.
- **TS Agent (Terminal Services Agent):** En servidores **RDS / Citrix** donde 50 usuarios navegan simultáneamente desde la misma dirección IP del servidor, el Collector tradicional no distingue quién originó cada flujo; instalar **TS Agent** asigna rangos únicos de puertos TCP origen a cada usuario para que FortiGate aplique políticas individuales por sesión.
- **SAML 2.0 para SSO Cloud:** Cuando los usuarios autentican contra **Microsoft Entra ID (Azure AD)**, **Okta** o **FortiAuthenticator** en SSL-VPN o ZTNA, SAML 2.0 delega login + MFA directamente al IdP sin sincronizar contraseñas en FortiGate.

## Errores comunes

- Mezclar un grupo `type firewall` (LDAP activo) esperando SSO transparente, disparando un Captive Portal inesperado o bloqueando conexiones sin HTTP.
- Instalar el DC Agent en un solo Domain Controller cuando existen múltiples DCs activos en la red.
- Tener registros PTR/DNS obsoletos en las subredes DHCP, haciendo que el Collector asocie la identidad del usuario a una IP antigua.
- Colocar una política genérica sin `groups` por encima de las reglas basadas en identidad FSSO, impidiendo que el tráfico alcance las reglas departamentales.

## Checklist antes de avanzar

- [ ] Probar consultas LDAP/LDAPS y pertenencia a grupos mediante `diagnose test authserver ldap`.
- [ ] Explicar los puertos FSSO: DC Agent -> Collector (`UDP/8002`) y Collector -> FortiGate (`TCP/8000`).
- [ ] Diferenciar grupos `firewall` frente a `fsso-service` y ubicar reglas de identidad antes que reglas genéricas.
- [ ] Auditar usuarios e IPs activas con `diagnose debug authd fsso list` y `diagnose firewall auth list`.
