---
title: "FortiGate 16 · Introducción a FortiSASE, Zero Trust (ZTNA) y Edge Remoto"
order: 25
category: "Fortinet FortiGate"
description: "Arquitectura SASE convergente: convergencia de SD-WAN con Security Service Edge (SSE), FWaaS, SWG, CASB, Zero Trust Network Access (ZTNA) y FortiClient."
readTimeMinutes: 25
---

# Manual Técnico: Introducción a FortiSASE y ZTNA

## 1. ¿Por qué nace SASE (Secure Access Service Edge)?

El modelo clásico de "castillo y foso" —donde todo el tráfico remoto viajaba por VPN hacia el datacenter central solo para salir a SaaS (Microsoft 365, Google Workspace, Salesforce)— genera alta latencia (*hairpinning*) y cuellos de botella. **SASE**, definido por Gartner y materializado en **FortiSASE**, lleva la pila completa de seguridad de FortiOS a puntos de presencia (PoPs) distribuidos globalmente en la nube:

```text
[ Usuario Remoto + FortiClient ] === Túnel ZTNA / VPN ===> [ FortiSASE Cloud PoP ] ---> SaaS / Internet
                                                                    |
                                                      (FWaaS + SWG + CASB + DLP + IPS)
                                                                    |
                                                            Túnel IPsec SD-WAN
                                                                    v
                                                      [ Datacenter / FortiGate HQ ]
```

---

## 2. Pilares de FortiSASE

1. **FWaaS (Firewall as a Service)**: Políticas de red y control de aplicaciones idénticas a FortiGate aplicadas al trabajador remoto en cualquier lugar.
2. **SWG (Secure Web Gateway)**: Inspección SSL profunda, Web Filtering y Antivirus directamente en la nube más cercana al usuario.
3. **CASB (Cloud Access Security Broker)**: Visibilidad y control granular sobre aplicaciones SaaS (por ejemplo, permitir descarga de archivos en OneDrive corporativo pero bloquear subida a cuentas personales).
4. **ZTNA (Zero Trust Network Access)**: Sustituye el acceso VPN tradicional de red completa ("si estás en la VPN ves toda la subred") por **acceso por aplicación con verificación continua de identidad y postura del dispositivo** (antivirus activo, parches al día, cifrado de disco).

---

## 3. Integración ZTNA entre FortiGate y FortiSASE

Un FortiGate local puede actuar como **ZTNA Application Gateway (Access Proxy)** sincronizado con FortiClient EMS:

```fortigate
config firewall access-proxy
    edit "ZTNA_PORTAL_INTERNO"
        set vip "VIP_ZTNA_EXT"
        set client-cert enable
        config api-gateway
            edit 1
                set url-map "/erp"
                set service http
                config realservers
                    edit 1
                        set ip 10.10.50.25
                        set port 8080
                    next
                end
            next
        end
    next
end
```

---

## 4. Comandos de Verificación ZTNA en FortiGate

```fortigate
# Verificar estado de etiquetas ZTNA sincronizadas con EMS
diagnose endpoint fctems test-connectivity
diagnose firewall dynamic list

# Ver sesiones activas del proxy de acceso ZTNA
diagnose wad stats ztna
```
