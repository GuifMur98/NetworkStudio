# HSRP: Gateway redundante de primer salto

## Objetivos

- Comprender los protocolos de redundancia de primer salto (FHRP).
- Configurar HSRP versión 2 (Hot Standby Router Protocol - Cisco).
- Manipular la prioridad HSRP y el parámetro `preempt`.
- Reconocer la dirección MAC virtual utilizada por HSRPv2 (`0000.0C9F.Fxxx`).
- Comprobar la tolerancia a fallos transparente para los hosts finales.

## Topología

```text
       [ R1 (HSRP Active - Prio 110) ]     [ R2 (HSRP Standby - Prio 100) ]
                    \                         /
              Gi0/0  \                       /  Gi0/0
                      [   SW1 (Switch LAN)   ]
                                     |
                                  [ PC1 ] (Gateway Virtual: 192.168.1.1)
```

## Direccionamiento

| Dispositivo | Interfaz | IP Física | IP Virtual HSRP | Prioridad HSRP | Rol |
|---|---|---|---|---|---|
| R1 | Gi0/0 | 192.168.1.2/24 | 192.168.1.1 | 110 (Preempt) | Active |
| R2 | Gi0/0 | 192.168.1.3/24 | 192.168.1.1 | 100 (Default) | Standby |
| PC1 | Eth0 | 192.168.1.100/24 | — | — | Default GW: 192.168.1.1 |

## Tareas

### Tarea 1 — Configuración de R1
1. Configura Gi0/0 con IP 192.168.1.2 255.255.255.0.
2. Ingresa a la interfaz y habilita HSRP versión 2: `standby version 2`.
3. Asigna la IP virtual del grupo 1: `standby 1 ip 192.168.1.1`.
4. Eleva la prioridad: `standby 1 priority 110`.
5. Habilita apropiación de rol: `standby 1 preempt`.

### Tarea 2 — Configuración de R2
1. Configura Gi0/0 con IP 192.168.1.3 255.255.255.0.
2. `standby version 2`
3. `standby 1 ip 192.168.1.1`
4. Mantén la prioridad por defecto 100.

### Tarea 3 — Verificación y Prueba de Conmutación
1. En PC1: `ip 192.168.1.100/24 192.168.1.1`.
2. Haz ping a 192.168.1.1 desde PC1.
3. En R1 ejecuta: `interface Gi0/0` -> `shutdown`.
4. En R2 observa cómo pasa de Standby a Active con `show standby brief`.
5. Restablece R1 con `no shutdown` y observa cómo recupera el rol activo gracias a `preempt`.

## Verificación

- `show standby brief` en ambos routers mostrando claramente Active y Standby.
- `show standby` observando la MAC virtual generada `0000.0c9f.f001`.

## Preguntas de repaso

1. ¿Cuál es el propósito del comando `standby preempt` en HSRP?
   *Permite que un router con mayor prioridad recupere inmediatamente el rol de router Activo cuando vuelve a estar en línea.*
2. ¿Cuál es el formato de la dirección MAC virtual para HSRP versión 1 vs versión 2?
   *HSRPv1: 0000.0C07.ACxx (donde xx es el número de grupo en hex).*
   *HSRPv2: 0000.0C9F.Fxxx (soporta grupos de 0 a 4095).*
3. ¿Cuáles son otros protocolos FHRP estándares alternativos a HSRP?
   *VRRP (Virtual Router Redundancy Protocol - IEEE estándar) y GLBP (Gateway Load Balancing Protocol - Cisco con balanceo de carga activo).*
