# Port Security y mitigación en capa 2

## Objetivos

- Mitigar ataques de agotamiento de tabla CAM (*MAC flooding*).
- Habilitar y configurar Port Security en puertos de acceso en Cisco IOS.
- Analizar los métodos de asignación de MAC: Estática, Dinámica y Sticky.
- Diferenciar los tres modos de violación: Protect, Restrict y Shutdown.

## Topología

```text
[ PC1 (Dispositivo Legítimo) ] --- Gi0/1 (Port Security Sticky) [ SW1 (Catalyst L2) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| SW1 | SVI VLAN 1 | 192.168.1.2/24 |
| PC1 | Eth0 | 192.168.1.10/24 |

## Tareas

### Tarea 1 — Configuración en SW1
1. Ingresa a la interfaz Gi0/1:
   - `switchport mode access`
   - `switchport port-security`
   - `switchport port-security maximum 1`
   - `switchport port-security mac-address sticky`
   - `switchport port-security violation restrict`

### Tarea 2 — Aprendizaje y Verificación
1. En PC1 envía un ping o tráfico ARP: `ping 192.168.1.2`.
2. En SW1 ejecuta `show port-security address` para ver la MAC registrada en la configuración activa.

## Verificación

- `show port-security interface GigabitEthernet0/1` confirmando que Port Security está Enabled y la MAC aprendida.

## Preguntas de repaso

1. ¿Qué diferencia al modo de violación `restrict` del modo `protect`?
   *Ambos descartan el tráfico no autorizado, pero `restrict` incrementa el contador de violaciones y envía un trap SNMP y mensaje Syslog.*
2. ¿Qué ocurre en el modo de violación `shutdown` por defecto?
   *El puerto se apaga de inmediato y entra en estado `err-disabled`, requiriendo intervención administrativa o errdisable recovery.*
3. ¿Por qué es muy útil la opción `mac-address sticky`?
   *Aprende dinámicamente la MAC del primer equipo conectado y la guarda en la running-config, pudiendo persistir en la startup-config con copy run start.*
