---
title: "Listas de Control de Acceso (ACL): Estándar y Extendidas"
order: 2
duration: 50
objectives:
  - "Comprender la lógica de filtrado de paquetes de capa 3 y 4 de las ACLs de Cisco IOS."
  - "Diferenciar entre ACLs estándar (filtran solo por IP origen) y ACLs extendidas (filtran por IP origen/destino, protocolo y puertos)."
  - "Configurar ACLs numeradas y nombradas, aplicarlas en interfaces (in/out) y dominar la regla del Implicit Deny Any."
examTopics: ["5.6", "5.6.a", "5.6.b", "5.6.c"]
lab: "lab-20-acl-extendida"
quiz:
  - q: "¿Cuál es la regla de oro para la ubicación de ACLs Estándar y Extendidas en una topología de red según las mejores prácticas de Cisco?"
    options:
      - "ACLs Estándar lo más cerca posible del DESTINO; ACLs Extendidas lo más cerca posible del ORIGEN."
      - "ACLs Estándar lo más cerca del ORIGEN; ACLs Extendidas lo más cerca del DESTINO."
      - "Ambas deben ubicarse exclusivamente en los switches de capa de acceso."
      - "Deben colocarse siempre en el router de salida a Internet."
    answer: 0
    explain: "Las ACLs estándar filtran solo por IP de origen; si se colocan cerca del origen pueden bloquear el acceso a recursos legítimos. Las ACLs extendidas filtran por destino y puerto, por lo que deben colocarse cerca del origen para no desperdiciar ancho de banda en la red."
  - q: "¿Qué sucede al final de toda lista de control de acceso en Cisco IOS si un paquete no coincide con ninguna de las sentencias permitidas?"
    options:
      - "Es descartado silenciosamente por el 'deny ip any any' implícito al final de la lista."
      - "Es aceptado automáticamente por defecto."
      - "Es enviado a la interfaz Loopback0 para inspección."
      - "Genera una alerta de correo electrónico al administrador."
    answer: 0
    explain: "Toda ACL en Cisco IOS contiene una sentencia invisible al final: un descarte implícito (Implicit Deny). Si un paquete no hace 'match' con ninguna regla explícita, se descarta."
  - q: "¿Cuál es el rango numérico reservado para las ACLs IPv4 Extendidas tradicionales?"
    options:
      - "100 a 199 y 2000 a 2699"
      - "1 a 99 y 1300 a 1999"
      - "1000 a 1999"
      - "300 a 399"
    answer: 0
    explain: "Las ACLs estándar usan los rangos 1-99 y 1300-1999. Las ACLs extendidas usan los rangos 100-199 y 2000-2699."
  - q: "¿Qué palabra clave en una ACL extendida permite el tráfico de respuesta TCP establecido iniciado por hosts internos?"
    options:
      - "established"
      - "return-traffic"
      - "ack-only"
      - "reply-permit"
    answer: 0
    explain: "La palabra clave 'established' en una regla TCP verifica si los bits ACK o RST están activados en el encabezado TCP, lo que indica que el paquete pertenece a una conexión ya establecida previamente."
---

## Para qué sirve este tema

Las **Listas de Control de Acceso (ACL - Access Control Lists)** son el mecanismo fundamental de filtrado de tráfico en routers y switches multicapa Cisco. Operan como un firewall de paquetes sin estado (*stateless*), examinando las cabeceras de **capa 3 (IP origen y destino)** y **capa 4 (TCP, UDP, puertos de aplicación como HTTP 80, HTTPS 443, SSH 22)** para decidir si un paquete debe ser reenviado (`permit`) o descartado (`deny`).

## ACLs Estándar vs ACLs Extendidas

| Característica | ACL Estándar | ACL Extendida |
|---|---|---|
| **Criterios de filtrado** | **Únicamente la dirección IP de origen**. | **IP origen, IP destino, Protocolo (TCP/UDP/ICMP/IP) y Puertos de Capa 4**. |
| **Rango numerado clásico** | `1 – 99` y `1300 – 1999` | `100 – 199` y `2000 – 2699` |
| **Sintaxis nombrada** | `ip access-list standard <NOMBRE>` | `ip access-list extended <NOMBRE>` |
| **Regla de ubicación recomendada** | **Lo más cerca posible del DESTINO** (para evitar bloquear destinos legítimos). | **Lo más cerca posible del ORIGEN** (para no consumir ancho de banda inútilmente en la red). |

```text
               [ Origen ] ===================== Red WAN =====================> [ Destino ]
                   |                                                                |
                   v                                                                v
         [ ACL Extendida AQUÍ ]                                           [ ACL Estándar AQUÍ ]
  (Filtra con precisión de puerto y destino                         (Filtra solo por IP de origen;
   antes de cruzar la WAN)                                           si se pone antes, bloquea todo)
```

## Reglas de Procesamiento de una ACL

1. **Evaluación de arriba a abajo**: El router compara el paquete secuencialmente línea por línea.
2. **First Match (Primera coincidencia)**: En cuanto una regla coincide con el paquete, el router ejecuta la acción (`permit` o `deny`) y **detiene la evaluación** inmediatamente.
3. **Implicit Deny Any (Descarte implícito final)**: Si el paquete no coincide con ninguna de las líneas de la ACL, cae en la regla invisible final `deny any` y es descartado. **Toda ACL requiere al menos una sentencia permit**, o de lo contrario bloqueará el 100% del tráfico.

## Configuración de ACLs en Cisco IOS

### 1. ACL Estándar Nombrada
Permitir únicamente al host del administrador (`192.168.10.50`) acceder a la red de servidores `10.0.0.0/24`:

```cisco
Router(config)# ip access-list standard FILTRO_ADMIN
Router(config-std-nacl)# permit host 192.168.10.50
Router(config-std-nacl)# deny any

! Aplicar en la interfaz más cercana al destino (salida hacia servidores)
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# ip access-group FILTRO_ADMIN out
```

### 2. ACL Extendida Nombrada (Casos Reales)
Escenario: La LAN de ventas (`192.168.20.0/24`) solo puede navegar a páginas Web (HTTP 80 y HTTPS 443) y resolver DNS en el servidor `8.8.8.8`. Todo lo demás debe bloquearse.

```cisco
Router(config)# ip access-list extended REGLAS_VENTAS
! Regla 1: Permitir consultas DNS al servidor 8.8.8.8 por UDP 53
Router(config-ext-nacl)# permit udp 192.168.20.0 0.0.0.255 host 8.8.8.8 eq 53

! Regla 2: Permitir navegación web HTTP (puerto 80) hacia cualquier destino
Router(config-ext-nacl)# permit tcp 192.168.20.0 0.0.0.255 any eq 80

! Regla 3: Permitir navegación segura HTTPS (puerto 443) hacia cualquier destino
Router(config-ext-nacl)# permit tcp 192.168.20.0 0.0.0.255 any eq 443

! Regla 4: Denegar explícitamente y registrar en log cualquier otro intento
Router(config-ext-nacl)# deny ip any any log

! Aplicar lo más cerca del origen (tráfico entrante a la interfaz LAN)
Router(config)# interface GigabitEthernet0/0/0
Router(config-if)# ip access-group REGLAS_VENTAS in
```

### Operadores de Puerto en ACLs Extendidas:
- `eq <puerto>`: Igual a (Equal). Ej. `eq 22`, `eq www`, `eq 443`.
- `neq <puerto>`: No igual a (Not equal).
- `lt <puerto>`: Menor que (Less than).
- `gt <puerto>`: Mayor que (Greater than).
- `range <inicio> <fin>`: Rango inclusivo. Ej. `range 1024 65535`.

## Verificación y Edición con Números de Secuencia

En las versiones modernas de Cisco IOS, las ACLs se organizan mediante números de secuencia (10, 20, 30...), lo que permite insertar o borrar reglas intermedias sin necesidad de borrar y reescribir toda la lista:

```cisco
Router# show access-lists
Extended IP access list REGLAS_VENTAS
    10 permit udp 192.168.20.0 0.0.0.255 host 8.8.8.8 eq domain (124 matches)
    20 permit tcp 192.168.20.0 0.0.0.255 any eq www (450 matches)
    30 permit tcp 192.168.20.0 0.0.0.255 any eq 443 (1890 matches)
    40 deny ip any any log (35 matches)

! Para insertar una nueva regla entre la línea 10 y la 20:
Router(config)# ip access-list extended REGLAS_VENTAS
Router(config-ext-nacl)# 15 permit icmp 192.168.20.0 0.0.0.255 any echo
```

## Errores comunes

- **Confundir la dirección IN vs OUT en la interfaz**:
  - `in`: Los paquetes son filtrados apenas entran a la interfaz del router, **antes** de consultar la tabla de enrutamiento.
  - `out`: Los paquetes entran al router, se enrutan y se filtran **justo antes** de ser transmitidos por el cable de la interfaz de salida.
- **Olvidar el descarte implícito (Implicit Deny)**: Si creas una ACL con solo `deny host 192.168.1.5` y la aplicas a la interfaz, bloquearás a ese host pero **también a todos los demás hosts de la empresa**, porque todo paquete no mencionado cae en el descarte implícito. Siempre debes incluir un `permit ip any any` si tu objetivo era bloquear solo a un host puntual.

## Checklist antes de avanzar

- [ ] Conozco las reglas de ubicación de ACLs Estándar (cerca del destino) y Extendidas (cerca del origen).
- [ ] Entiendo el principio de First Match y el Implicit Deny Any.
- [ ] Sé cómo usar la máscara wildcard en las sentencias de ACL.
- [ ] Sé cómo insertar reglas intermedias utilizando números de secuencia.
- [ ] Entiendo la diferencia entre `access-group in` y `access-group out`.
