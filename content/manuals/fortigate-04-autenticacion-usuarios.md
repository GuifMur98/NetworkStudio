---
title: "FortiGate 04 · Autenticación de Usuarios, Grupos, LDAP y RADIUS"
order: 13
category: "Fortinet FortiGate"
description: "Control de acceso basado en identidad en FortiOS: usuarios locales con 2FA FortiToken, integración con Active Directory vía LDAP, servidores RADIUS y portales cautivos."
readTimeMinutes: 25
---

# Manual Técnico: Autenticación de Usuarios en FortiGate

## 1. Autenticación Activa vs Pasiva

FortiGate distingue dos mecanismos para identificar a los usuarios detrás de las direcciones IP:
- **Autenticación Activa**: El firewall solicita explícitamente credenciales mediante un portal cautivo HTTP/HTTPS, SSH o cliente VPN SSL/IPsec.
- **Autenticación Pasiva**: El firewall identifica al usuario de forma transparente sin interrumpir su sesión (por ejemplo mediante FSSO o SAML).

---

## 2. Usuarios Locales y Grupos de Firewall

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

## 3. Integración con Active Directory vía LDAP (LDAPS)

Conectar FortiGate a un controlador de dominio Windows Server permite autenticar usuarios usando sus credenciales corporativas existentes:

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
    next
end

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

---

## 4. Aplicación en Políticas y Portal Cautivo

Para exigir autenticación en una política de salida web, se incluye el grupo en `groups` junto con la dirección IP de origen:

```fortigate
config firewall policy
    edit 10
        set name "AUTH_LAN_WEB"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "LAN_CORP"
        set dstaddr "all"
        set groups "GRP_INGENIERIA"
        set action accept
        set schedule "always"
        set service "HTTP" "HTTPS"
        set nat enable
    next
end
```

---

## 5. Comandos de Diagnóstico de Autenticación

```fortigate
# Probar consulta LDAP directamente desde CLI
diagnose test authserver ldap "AD_CORP_LDAPS" jdoe PasswordPrueba

# Listar usuarios actualmente autenticados en el firewall
diagnose firewall auth list

# Debug en tiempo real del demonio fnbamd (autenticación)
diagnose debug application fnbamd -1
diagnose debug enable
```
