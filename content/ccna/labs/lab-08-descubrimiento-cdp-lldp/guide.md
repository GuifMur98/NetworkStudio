# Descubrimiento de vecinos: CDP y LLDP

## Objetivos

- Diferenciar entre CDP (propietario de Cisco) y LLDP (estándar IEEE 802.1AB).
- Habilitar y deshabilitar protocolos de descubrimiento tanto de forma global como por interfaz.
- Interpretar las tablas de vecinos para documentar topologías de red en capa 2.
- Reconocer riesgos de seguridad asociados al envío de tramas de descubrimiento en puertos de acceso.

## Topología

```text
                  [ R1 (Router vIOS) ]
                   /                \
           Gi0/0  /                  \  Gi0/1
                 /                    \
        [ SW1 (Switch 1) ] ===== [ SW2 (Switch 2) ]
                      Gi0/1        Gi0/1
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP |
|---|---|---|
| R1 | Gi0/0 | 10.0.1.1/24 |
| R1 | Gi0/1 | 10.0.2.1/24 |
| SW1 | SVI VLAN 1 | 10.0.1.2/24 |
| SW2 | SVI VLAN 1 | 10.0.2.2/24 |

## Tareas

### Tarea 1 — Verificación y Ajuste de CDP
1. En R1 ejecuta: `show cdp neighbors` y observa los nombres de equipos remotos, interfaces locales, capacidades y plataforma.
2. Desactiva CDP en un puerto no utilizado o hacia el usuario con `no cdp enable`.

### Tarea 2 — Configuración de LLDP
1. En R1, SW1 y SW2 ejecuta en configuración global: `lldp run`.
2. En las interfaces conectadas valida que estén activados `lldp transmit` y `lldp receive`.

## Verificación

- `show cdp neighbors` en R1 mostrando SW1 y SW2.
- `show lldp neighbors` en SW1 y SW2 mostrando sus enlaces vecinos.
- `show lldp neighbors detail` para observar direcciones de gestión y capacidades anunciadas.

## Preguntas de repaso

1. ¿En qué capa del modelo OSI operan CDP y LLDP?
   *En la Capa 2 (Enlace de datos), lo que permite descubrir vecinos sin necesidad de que compartan subred IP.*
2. ¿Por qué se recomienda desactivar CDP y LLDP en puertos que conectan a endpoints de usuario o enlaces externos?
   *Por seguridad: estos protocolos anuncian modelo de equipo, versión de IOS, capacidades y direcciones IP a cualquier dispositivo conectado.*
3. ¿Cuál es el estándar IEEE de LLDP?
   *IEEE 802.1AB.*
