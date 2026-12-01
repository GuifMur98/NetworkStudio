# Integrador 1: Subnetting, Rutas Estáticas y ACLs

## Objetivos

- Integrar conceptos de direccionamiento IPv4 con cálculo de subredes.
- Desplegar topología WAN y LAN interconectando Sede Central (HQ) y Sucursal (Branch).
- Aplicar listas de control de acceso para proteger servidores críticos en la DMZ.
- Validar conectividad y políticas de seguridad extremo a extremo.

## Topología

```text
[ ADMIN-PC (172.16.10.10) ] --- [ SW1 ] --- [ HQ-R1 ] ===== WAN (10.0.0.0/30) ===== [ BRANCH-R2 ] --- [ SW2 ] --- [ SERVER-DMZ (172.16.20.100) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| HQ-R1 | Gi0/0 | 10.0.0.1/30 |
| HQ-R1 | Gi0/1 | 172.16.10.1/24 |
| BRANCH-R2 | Gi0/0 | 10.0.0.2/30 |
| BRANCH-R2 | Gi0/1 | 172.16.20.1/24 |
| ADMIN-PC | Eth0 | 172.16.10.10/24 |
| SERVER-DMZ | Gi0/0 | 172.16.20.100/24 |

## Tareas

### Tarea 1 — Configuración de Interfaces y Rutas
1. Configura direccionamiento en HQ-R1 y BRANCH-R2.
2. Agrega rutas estáticas cruzadas:
   - En HQ-R1: `ip route 172.16.20.0 255.255.255.0 10.0.0.2`
   - En BRANCH-R2: `ip route 172.16.10.0 255.255.255.0 10.0.0.1`

### Tarea 2 — Políticas de Seguridad ACL
1. En BRANCH-R2 crea la lista extendida `PROTEGER_DMZ`:
   - `permit tcp host 172.16.10.10 host 172.16.20.100 eq 22`
   - `permit tcp host 172.16.10.10 host 172.16.20.100 eq 80`
   - `permit icmp host 172.16.10.10 host 172.16.20.100`
   - `deny ip any any log`
2. Aplica la ACL en la interfaz Gi0/1 en dirección outbound.

## Verificación

- `show ip route static` en ambos routers.
- Ping desde ADMIN-PC hacia SERVER-DMZ.
- `show access-lists` confirmando matches.

## Preguntas de repaso

1. ¿Qué ventaja ofrece colocar la ACL en BRANCH-R2 Gi0/1 en outbound vs Gi0/0 en inbound?
   *Al colocarla en Gi0/1 outbound se inspecciona el tráfico después del proceso de enrutamiento interno, protegiendo exclusivamente la interfaz hacia la DMZ.*
2. ¿Por qué es crucial incluir la directiva `log` en la regla `deny ip any any`?
   *Permite registrar en el servidor Syslog cualquier intento de intrusión no autorizado.*
3. ¿Cómo verificarías rápidamente si una regla de ACL no está recibiendo tráfico?
   *Ejecutando `show access-lists` y observando si el contador de matches permanece en 0.*
