---
title: "Arquitectura FortiOS, Interfaces, Zonas y Políticas Firewall Stateful"
order: 1
duration: 40
objectives:
  - "Navegar la jerarquía CLI de FortiOS ('config', 'edit', 'set', 'next', 'end') y comprender la tabla de sesiones stateful."
  - "Agrupar interfaces en Zonas de seguridad para escalar políticas sin reescribir reglas."
  - "Diseñar políticas ordenadas de lo específico a lo general respetando Implicit Deny."
examTopics: ["FG-1.1", "FG-1.2"]
lab: "fg-02-despliegue-basico"
quiz:
  - q: "¿En qué orden evalúa FortiGate las Firewall Policies cuando recibe el primer paquete de una sesión nueva?"
    options:
      - "De arriba hacia abajo (top-down, First Match) y denegando al final por Implicit Deny"
      - "Por ID numérico ascendente siempre"
      - "De más específica por IP automáticamente"
      - "Permite todo por defecto salvo regla deny explícita"
    answer: 0
    explain: "En FortiOS la secuencia visual en la lista (no el ID) determina qué regla aplica primero; si ninguna coincide, impacta Implicit Deny (ID 0)."
  - q: "¿Qué comando CLI de FortiOS guarda los cambios dentro de un bloque 'config ... edit ...'?"
    options:
      - "end (al salir del bloque config) o next (al guardar la entrada actual)"
      - "copy running-config startup-config"
      - "commit check"
      - "write memory"
    answer: 0
    explain: "FortiOS guarda los cambios en disco en cuanto ejecutas 'next' o 'end' (para cancelar usa 'abort')."
  - q: "¿Qué ventaja aporta agrupar port2 y port3 dentro de una Zona llamada 'ZONA_LAN' en FortiGate?"
    options:
      - "Simplifica las políticas apuntando a ZONA_LAN y bloquea tráfico intra-zona por defecto salvo habilitar intrazone"
      - "Convierte puertos en Ethernet hub"
      - "Desactiva inspección stateful"
      - "Activa BGP automático"
    answer: 0
    explain: "Las Zonas desacoplan reglas del puerto físico exacto y protegen tráfico intra-zona por defecto."
  - q: "¿Qué ajuste en interfaz FortiGate habilita administración HTTPS y ping desde LAN?"
    options:
      - "set allowaccess ping ssh https"
      - "set nat enable"
      - "set mode dhcp-relay"
      - "set security-level 100"
    answer: 0
    explain: "Sin 'allowaccess', el firewall ignora peticiones administrativas o ICMP dirigidas a la propia IP de su interfaz."
---
## Para qué sirve este tema

Fortinet FortiGate opera como **firewall stateful Next-Generation (NGFW)** evaluando sesiones completas mediante políticas declarativas y perfiles de inspección en profundidad. Dominar su CLI y Zonas es esencial desde el primer arranque en GNS3.

## 1. Jerarquía CLI en FortiOS 7.x

A diferencia de Cisco IOS, FortiOS persiste cambios al ejecutar `next` o `end` (usa `abort` para descartar sin guardar):

| Comando | Nivel | Función |
| :--- | :--- | :--- |
| `config system interface` | Tabla | Entra al contexto de interfaces |
| `edit port1` | Objeto | Selecciona o crea el objeto `port1` |
| `set ip 192.168.10.1/24` | Atributo | Asigna parámetro IP/máscara |
| `show` / `get` | Consulta | Muestra config personalizada / todos los defaults |
| `next` / `end` | Guardado | Guarda elemento actual / sale y confirma en disco |

```fortios
config system interface
    edit "port1"
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping ssh https
        set role wan
    next
    edit "port2"
        set ip 10.10.10.1 255.255.255.0
        set allowaccess ping
        set role lan
    next
end
```

## 2. Zonas de Seguridad y Políticas

- Al agrupar `port2` y `port3` en `ZONA_LAN`, tus políticas apuntan a `srcintf "ZONA_LAN"`, evitando rehacer reglas si cambias un cable o subinterfaz VLAN.
- Si ninguna política coincide, el tráfico impacta **Implicit Deny (Policy ID 0)** y se descarta.

## Errores comunes

- Creer que el número de `edit <id>` define el orden de evaluación en firewall policy (usa `move <id> before <other_id>`).
- Olvidar `set allowaccess ping` en `port2` y pensar que el equipo no responde en L3.
- Usar un `srcaddr`/`dstaddr` que no existe previamente en `config firewall address`.

## Checklist antes de avanzar

- [ ] Diferenciar `next`/`end` frente a `abort` en CLI FortiOS.
- [ ] Configurar `allowaccess` diferenciando WAN (mínimo acceso) vs LAN.
- [ ] Ordenar reglas específicas antes que reglas generales.
