---
title: "FortiGate 04 · Autenticación de Usuarios, Grupos, LDAP y RADIUS"
order: 13
category: "Fortinet FortiGate"
description: "Control de acceso basado en identidad en FortiOS: usuarios locales con 2FA FortiToken, integración con Active Directory vía LDAP, servidores RADIUS y portales cautivos."
readTimeMinutes: 45
---

# Manual Técnico: Autenticación de Usuarios, 2FA, LDAP, RADIUS y SAML en FortiGate

En redes empresariales modernas, basar las políticas de seguridad exclusivamente en direcciones IP resulta insuficiente: los usuarios se mueven entre VLANs corporativas, Wi-Fi, oficinas remotas y túneles VPN con direcciones asignadas dinámicamente por DHCP. El control de acceso basado en identidad (**Identity-Based Policies**) permite que **FortiOS 7.x** asocie cada sesión de red a un usuario nominal y a sus grupos de pertenencia, habilitando trazabilidad forense exacta en los logs y exigiendo autenticación multifactor (**MFA**) antes de autorizar recursos críticos.

Este manual explica en profundidad los modelos de autenticación activa y pasiva de FortiOS, el funcionamiento interno del demonio **`fnbamd`**, la configuración de usuarios locales con **FortiToken TOTP**, la integración segura con Active Directory mediante **LDAPS (TCP/636)**, el enlace con servidores **RADIUS** y proveedores **SAML 2.0**, el despliegue de **Portales Cautivos** y la metodología profesional de diagnóstico en CLI.

---

## 1. Modelos de Autenticación Activa vs Pasiva y Rol de `fnbamd`

![Flujo de autenticación activa LDAP, RADIUS, SAML 2.0 y FortiToken MFA en FortiGate](/illustrations/manuals/fortigate-04-autenticacion-usuarios.svg)

FortiGate clasifica toda identificación de usuarios en dos paradigmas operativos según si el usuario interactúa o no con un formulario o cliente de credenciales:

| Modelo | Mecanismo Interno | Experiencia de Usuario | Protocolos y Fuentes Soportadas |
| :--- | :--- | :--- | :--- |
| **Autenticación Activa** | FortiGate intercepta la conexión y exige credenciales explícitas antes de crear la sesión en firewall | Aparece portal cautivo HTTP/HTTPS, prompt SSH/VPN o redirección a IdP | Usuarios locales, **LDAP / LDAPS**, **RADIUS**, **TACACS+**, **SAML 2.0**, **FortiToken 2FA** |
| **Autenticación Pasiva (SSO)** | FortiGate recibe el mapeo `IP <-> Usuario <-> Grupos` desde un agente externo confiable sin pedir login | Completamente transparente tras iniciar sesión en Windows AD o en la estación | **FSSO** (*Fortinet Single Sign-On* Collector/DC Agent), **RADIUS Accounting**, **FortiClient EMS ZTNA** |

### Mecánica Interna del Demonio `fnbamd`
Cada vez que un usuario intenta autenticarse (ya sea mediante Portal Cautivo en LAN, administración del equipo, SSL-VPN o IPsec), el proxy HTTP/HTTPS o el motor de políticas delega la verificación al demonio **`fnbamd`** (*Fortinet Non-Blocking Authentication Daemon*). Este proceso asíncrono:
1. Evalúa las fuentes definidas dentro de los `user group` referenciados en la política de firewall.
2. Si la fuente es local, compara el hash de contraseña almacenado en la configuración y, si hay 2FA habilitado, solicita el token TOTP de 6 dígitos.
3. Si la fuente es remota (**LDAPS** o **RADIUS**), abre la conexión hacia el servidor externo, realiza el *Bind* con la cuenta de servicio (en LDAP), busca el atributo `sAMAccountName` para localizar el **Distinguished Name (`DN`)** real del usuario, intenta un segundo *Bind* usando la contraseña introducida por el usuario y consulta el atributo `memberOf` para validar si pertenece al grupo configurado en `config match`.
4. Si la autenticación es exitosa, registra al usuario en la tabla de usuarios autenticados en memoria (`diagnose firewall auth list`) junto con su IP origen, temporizador de expiración y grupos permitidos.

---

## 2. Usuarios Locales, Grupos de Firewall y Doble Factor (FortiToken 2FA)

FortiOS soporta contraseñas locales combinadas con tokens OTP basados en tiempo (**TOTP — RFC 6238**) mediante **FortiToken Hardware** o **FortiToken Mobile**, además de envío OTP por correo electrónico o SMS. Es importante recordar que **las políticas de firewall nunca aceptan usuarios individuales directamente**: todo usuario (local o remoto) debe pertenecer a un **`config user group`** para poder ser seleccionado en una regla.

```fortigate
config user local
    edit "jdoe"
        set type password
        set passwd EncuestasSeguras#2026
        set two-factor fortitoken
        set fortitoken "FTKMOB1234567890"
        set email-to "jdoe@empresa.local"
    next
end

config user group
    edit "GRP_INGENIERIA"
        set member "jdoe"
    next
end
```

---

## 3. Integración Segura con Active Directory (LDAPS), RADIUS y SAML 2.0

### Active Directory mediante LDAPS (TCP/636 sobre TLS)
El protocolo LDAP estándar (`TCP/389`) transmite tanto la contraseña de la cuenta de enlace (*Bind DN*) como las credenciales de cada usuario en texto claro. En producción se exige usar **LDAPS (`TCP/636`)** o `StartTLS`, importando previamente el certificado de la Autoridad Certificadora (CA) del dominio en `System > Certificates` para validar la identidad del Controlador de Dominio.

```fortigate
config user ldap
    edit "AD_CORP_LDAPS"
        set server "10.10.1.10"
        set cnid "sAMAccountName"
        set dn "dc=empresa,dc=local"
        set type regular
        set username "cn=fortigate_bind,ou=ServiceAccounts,dc=empresa,dc=local"
        set password "BindPasswordSegura!"
        set secure ldaps
        set port 636
        set ca-cert "CA_CORP_ROOT"
    next
end

# Vincular un User Group de FortiGate específicamente a un grupo de seguridad de Active Directory
config user group
    edit "GRP_AD_VPN"
        set member "AD_CORP_LDAPS"
        config match
            edit 1
                set server-name "AD_CORP_LDAPS"
                set group-name "CN=VPN_Users,OU=Grupos,DC=empresa,DC=local"
            next
        end
    next
end
```

### Servidor RADIUS Externo (FortiAuthenticator / FreeRADIUS / Microsoft NPS)
RADIUS (`UDP/1812` autenticación, `UDP/1813` accounting) es el método preferido cuando la infraestructura centraliza MFA externo mediante RADIUS Push/Access-Challenge (por ejemplo, Microsoft NPS con extensión Azure MFA o FortiAuthenticator). Si el servidor RADIUS devuelve el atributo VSA **`Fortinet-Group-Name`**, el `user group` de FortiGate realiza el emparejamiento dinámico contra el valor recibido.

```fortigate
config user radius
    edit "RADIUS_CORP"
        set server "10.10.1.20"
        set secret "RadiusSharedKey2026!"
        set auth-type auto
        set nas-ip 10.10.1.1
        set timeout 10
    next
end

config user group
    edit "GRP_RADIUS_WIFI"
        set member "RADIUS_CORP"
        config match
            edit 1
                set server-name "RADIUS_CORP"
                set group-name "WIFI_Corporativo"
            next
        end
    next
end
```

### SAML 2.0 (Federación Moderna con Entra ID / Okta / FortiAuthenticator)
Para portales cautivos HTTPS y SSL-VPN/ZTNA modernos, **SAML 2.0** delega completamente el proceso de autenticación, políticas de acceso condicional y MFA al Proveedor de Identidad (**IdP** en la nube o local). FortiGate actúa como **Service Provider (SP)** sin jamás tocar ni almacenar contraseñas del usuario: únicamente recibe y verifica criptográficamente una **Aserción SAML firmada** que incluye el nombre de usuario y el atributo de grupo.

---

## 4. Portales Cautivos, Políticas por Identidad y Timeouts de Sesión

Cuando una política de firewall incluye `set groups ...`, la evaluación cambia drásticamente respecto a una política tradicional por IP:
- Si el usuario de esa IP origen **ya está autenticado** y pertenece a alguno de los grupos de la política, el tráfico se evalúa normalmente.
- Si el usuario **no está autenticado** y el tráfico coincide con una política sin grupos debajo, simplemente pasa por esa otra regla. Si no existe ninguna regla sin autenticación debajo que acepte el flujo y el tráfico es HTTP/HTTPS (o protocolo habilitado en `config user setting`), FortiGate intercepta la petición, responde al navegador con un portal cautivo (`HTTP 302` / `401`) y solicita credenciales antes de permitir el acceso.

```fortigate
config user setting
    set auth-type http https ftp telnet
    set auth-timeout 480
    set auth-timeout-type idle-timeout
    set auth-cert "CERT_PORTAL_CORP"
end

config firewall policy
    edit 10
        set name "AUTH_LAN_WEB"
        set srcintf "port2"
        set dstintf "port1"
        set action accept
        set srcaddr "LAN_CORP"
        set dstaddr "all"
        set groups "GRP_AD_VPN" "GRP_INGENIERIA"
        set schedule "always"
        set service "HTTP" "HTTPS"
        set logtraffic all
        set nat enable
    next
end
```

### Comparativa de Tipos de Expiración (`auth-timeout-type`)
| Modo de Timeout | Comportamiento en FortiOS | Escenario de Aplicación |
| :--- | :--- | :--- |
| **`idle-timeout`** (Defecto) | El temporizador se reinicia con cada paquete del usuario; solo expira tras `N` minutos de inactividad total | Estaciones corporativas LAN donde el usuario trabaja continuamente |
| **`hard-timeout`** | Expira estrictamente tras `N` minutos desde el login aunque el usuario siga navegando activamente | Redes de invitados, contratistas temporales o salas de conferencia |
| **`new-session`** | Pasado el tiempo límite, bloquea la apertura de **nuevas** sesiones exigiendo re-login, pero mantiene vivas las descargas o llamadas ya abiertas | Entornos críticos donde no se debe cortar una videoconferencia o transferencia activa |

---

## 5. Caso Práctico Resuelto: Falla de Login en Portal Cautivo con Active Directory

**Escenario:** Se configura `AUTH_LAN_WEB` apuntando a `GRP_AD_VPN` (`AD_CORP_LDAPS`). Un usuario intenta abrir `https://www.wikipedia.org` desde la LAN, recibe el portal cautivo e introduce sus credenciales de dominio (`jdoe`), pero FortiGate devuelve *"Authentication Failed"* pese a que la contraseña funciona en su PC Windows.

**Diagnóstico paso a paso en CLI:**
1. **Probar directamente conectividad y búsqueda de grupos contra el servidor LDAP** sin pasar por el navegador:
   ```fortigate
   diagnose test authserver ldap "AD_CORP_LDAPS" jdoe PasswordPrueba
   ```
   Si el comando devuelve `authenticate 'jdoe' against 'AD_CORP_LDAPS' succeeded!` y muestra en pantalla los grupos `memberOf`, el servidor LDAP funciona y el problema está en la política o en `config match` del grupo. Si devuelve `failed`, activamos trazas de `fnbamd`.
2. **Depurar en vivo el demonio `fnbamd`:**
   ```fortigate
   diagnose debug reset
   diagnose debug application fnbamd -1
   diagnose debug enable
   ```
   **Salida típica revelando error de certificado LDAPS o Bind DN:**
   ```text
   [1820] handle_req-Rcvd auth req 4194305 for jdoe in GRP_AD_VPN opt=0000001b prot=0
   [472] __compose_group_list_from_req-Group 'GRP_AD_VPN', type 1
   [616] fnbamd_ldap_init-search filter is: sAMAccountName=jdoe
   [1082] __fnbamd_ldap_dns_cb-Resolved AD_CORP_LDAPS:10.10.1.10 to 10.10.1.10
   [910] fnbamd_ldap_start-Error 10002 (Peer certificate cannot be authenticated with given CA certificates)
   ```
   La salida identifica instantáneamente el problema: error TLS porque falta importar el certificado raíz de la CA corporativa (`ca-cert`) en FortiGate o el certificado del Domain Controller expiró/no incluye `10.10.1.10` en el campo SAN (*Subject Alternative Name*).
3. **Remediación y verificación:** Importar el certificado raíz de Active Directory en `System > Certificates`, asignarlo en `set ca-cert`, repetir `diagnose test authserver ldap` hasta obtener `succeeded` y validar el usuario conectado en memoria:
   ```fortigate
   diagnose firewall auth list
   diagnose debug disable
   diagnose debug reset
   ```

---

## 6. Batería de Comandos de Verificación y Diagnóstico

```fortigate
# 1. Pruebas sintéticas desde CLI hacia LDAP, RADIUS o usuario local
diagnose test authserver ldap "AD_CORP_LDAPS" jdoe PasswordPrueba
diagnose test authserver radius "RADIUS_CORP" pap jdoe PasswordPrueba

# 2. Listar usuarios actualmente autenticados en la tabla del firewall (IP, usuario, grupo, expiración)
diagnose firewall auth list

# 3. Expulsar sesiones de autenticación específicas o limpiar tabla de autenticación
diagnose firewall auth filter clear
diagnose firewall auth filter method fw
diagnose firewall auth clear
```

---

## Errores Comunes y Troubleshooting en Producción

1. **`fnbamd` agota tiempo de espera (*timeout*) sin llegar al AD/RADIUS:** El tráfico originado por el propio FortiGate usa la IP de la interfaz más cercana según la tabla de rutas (que a menudo no está autorizada en los clientes NAS del servidor RADIUS o no atraviesa una VPN IPsec si no tiene IP origen configurada). **Solución:** Especificar `set source-ip <IP_LAN_FGT>` en `config user ldap` / `config user radius` y validar rutas hacia `10.10.1.x`.
2. **El usuario autentica correctamente en `diagnose test authserver`, pero no hace match en la política:** El parámetro `group-name` en `config match` tiene un error de mayúsculas/espacios o no coincide exactamente con el **Distinguished Name (`DN`)** completo del grupo en Active Directory (`CN=...,OU=...,DC=...`). **Solución:** Copiar literalmente el DN devuelto en la salida de `diagnose test authserver ldap`.
3. **Advertencia de certificado no confiable en el navegador al abrir sitios HTTPS antes de autenticarse:** Para mostrar el formulario de portal cautivo cuando la primera petición del usuario es HTTPS, FortiGate debe interceptar la conexión TLS usando `auth-cert`. Si utiliza el certificado autofirmado de fábrica (`Fortinet_Factory`), los navegadores modernos bloquearán la redirección. **Solución:** Emitir e instalar un certificado firmado por la PKI interna corporativa y configurar redirección por FQDN confiable en `config user setting`.
4. **Olvidar desactivar `diagnose debug application fnbamd -1`:** Deja el buffer de depuración activo consumiendo recursos de consola. **Solución:** Ejecutar siempre `diagnose debug disable` y `diagnose debug reset`.

---

## Checklist de Dominio y Verificación Rápida

- [ ] Distingues entre autenticación **activa** (Portal Cautivo, VPN, SAML) y autenticación **pasiva/SSO** (FSSO, RADIUS Accounting, EMS ZTNA).
- [ ] Configuras usuarios locales con **FortiToken TOTP** y entiendes que las políticas siempre referencian **`user group`**, nunca usuarios sueltos.
- [ ] Integras Active Directory mediante **LDAPS (TCP/636)** validando certificados CA y emparejando grupos mediante **DN exacto** en `config match`.
- [ ] Ajustas `auth-timeout-type` (`idle-timeout`, `hard-timeout`, `new-session`) y despliegas certificados corporativos para portales cautivos HTTPS sin alertas.
- [ ] Diagnosticas fallos de identidad en segundos con `diagnose test authserver`, `diagnose firewall auth list` y `diagnose debug application fnbamd -1`.
