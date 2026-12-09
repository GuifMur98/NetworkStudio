---
title: "NAT: Estático, Dinámico y Port Address Translation (PAT)"
order: 1
duration: 45
objectives:
  - "Comprender la necesidad y terminología de Network Address Translation (Inside Local, Inside Global, Outside Local, Outside Global)."
  - "Configurar NAT Estático (1:1), NAT Dinámico con pool de IPs públicas y NAT Overload (PAT) con sobrecarga de interfaz o pool."
  - "Interpretar y depurar la tabla de traducciones con show ip nat translations y debug ip nat."
examTopics: ["4.1", "4.2"]
lab: "lab-18-nat-overload-pat"
quiz:
  - q: "En la terminología Cisco de NAT, ¿qué representa la dirección 'Inside Local'?"
    options:
      - "La dirección IP privada asignada a un host dentro de la red interna corporativa."
      - "La dirección IP pública registrada en Internet con la que el mundo exterior ve al host interno."
      - "La dirección IP del servidor web en Internet visto desde afuera."
      - "La dirección MAC de la interfaz serial del router."
    answer: 0
    explain: "Inside Local es la IP privada real asignada al host interno en la LAN. Inside Global es la IP pública traducida con la que sale a Internet."
  - q: "¿Cómo diferencia Port Address Translation (PAT / NAT Overload) los flujos de tráfico de miles de hosts internos que comparten una única dirección IP pública?"
    options:
      - "Mediante el número de puerto TCP o UDP de origen asignado a cada sesión."
      - "Mediante la dirección MAC de los hosts."
      - "Cambiando la máscara de subred de cada paquete en tránsito."
      - "Asignando un número de VLAN diferente a cada conexión."
    answer: 0
    explain: "PAT utiliza los números de puerto TCP/UDP de origen (de 16 bits, hasta 65,535 puertos teóricos) para mapear múltiples conexiones internas a una sola IP pública."
  - q: "¿Cuál es la palabra clave indispensable al final del comando 'ip nat inside source list' para activar PAT?"
    options:
      - "overload"
      - "pat-enable"
      - "multi-user"
      - "port-share"
    answer: 0
    explain: "La palabra clave 'overload' instruye a Cisco IOS a realizar traducción de puertos (PAT) en lugar de asignar una IP pública exclusiva por host."
  - q: "¿Qué comando borra todas las entradas dinámicas de la tabla de traducciones NAT activas?"
    options:
      - "clear ip nat translation *"
      - "no ip nat translations"
      - "delete nat cache all"
      - "ip nat reset session"
    answer: 0
    explain: "El comando 'clear ip nat translation *' vacía la tabla NAT de todas las entradas dinámicas activas."
---

## Para qué sirve este tema

Debido al agotamiento de las direcciones **IPv4 públicas** en los años 90 (RFC 1918), se desarrolló **NAT (Network Address Translation - RFC 3022)** como solución inmediata para prolongar la vida útil de IPv4. NAT permite que redes privadas completas utilicen rangos de IPs privadas (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) internamente y traduzcan estas direcciones a una o pocas direcciones IPv4 públicas enrutables en Internet al salir por el router de borde.

## Terminología Oficial de Cisco para NAT

Comprender estos 4 términos es crucial para responder correctamente las preguntas del examen CCNA:

| Término | Definición | Ejemplo |
|---|---|---|
| **Inside Local** | Dirección IP privada real asignada al host en la LAN interna. | `192.168.1.50` |
| **Inside Global** | Dirección IP pública con la que el router presenta al host interno ante el mundo exterior. | `203.0.113.15` |
| **Outside Local** | Dirección IP del host externo (servidor en Internet) tal como la ve la red interna. | `198.51.100.80` |
| **Outside Global** | Dirección IP pública real del host externo en Internet. Generalmente idéntica a Outside Local. | `198.51.100.80` |

```text
[ PC Interna ]                      [ Router de Borde ]                     [ Servidor Web ]
192.168.1.50:52134                  NAT Inside  |  NAT Outside              198.51.100.80:80
(Inside Local)                                  |                           (Outside Global)
       |                                        |                                  |
       +===> [Paquete: 192.168.1.50 -> 198.51.100.80]                              |
                                                |                                  |
                        Traduce IP Origen a:    |                                  |
                        203.0.113.15:40120 =====+===> [Paquete: 203.0.113.15 -> 198.51.100.80]
                        (Inside Global)
```

## Tipos de NAT

### 1. NAT Estático (Mapeo Uno a Uno)
Mapea permanentemente una dirección IP privada local a una dirección IP pública global fija. Es bidireccional y se utiliza para publicar servidores internos (web, correo, bases de datos) hacia Internet.

```cisco
Router(config)# ip nat inside source static 192.168.1.10 203.0.113.10
```

### 2. NAT Dinámico (Mapeo Muchos a Muchos)
Mapea hosts internos privados a un conjunto (*pool*) de direcciones públicas. Si el pool tiene 5 direcciones públicas, solo 5 hosts internos pueden navegar simultáneamente; el sexto host debe esperar a que alguno libere su traducción.

```cisco
Router(config)# ip nat pool MI_POOL 203.0.113.20 203.0.113.25 netmask 255.255.255.248
Router(config)# access-list 1 permit 192.168.1.0 0.0.0.255
Router(config)# ip nat inside source list 1 pool MI_POOL
```

### 3. Port Address Translation (PAT / NAT Overload)
Es el tipo de NAT implementado en el 99% de las empresas y hogares. Asocia múltiples direcciones privadas internas a **una sola dirección IP pública** (o a las pocas IPs del pool) diferenciando cada conexión mediante el **número de puerto TCP/UDP de origen** (campo de 16 bits).

#### Configuración de PAT con Sobrecarga de la Interfaz WAN (Típico enlace con IP dinámica):
```cisco
! 1. Definir interfaces Inside y Outside
Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# description LAN Corporativa
Router(config-if)# ip nat inside

Router(config)# interface GigabitEthernet0/0/0
Router(config-if)# description WAN hacia ISP
Router(config-if)# ip nat outside

! 2. Crear ACL que identifique el tráfico privado permitido para traducir
Router(config)# access-list 1 permit 192.168.1.0 0.0.0.255

! 3. Activar PAT ligando la ACL con la interfaz WAN pública usando overload
Router(config)# ip nat inside source list 1 interface GigabitEthernet0/0/0 overload
```

## Comandos de Verificación y Diagnóstico

```cisco
Router# show ip nat translations
Pro Inside global          Inside local           Outside local          Outside global
tcp 203.0.113.1:40120      192.168.1.50:52134     198.51.100.80:80       198.51.100.80:80
icmp 203.0.113.1:1         192.168.1.50:1         8.8.8.8:1              8.8.8.8:1

Router# show ip nat statistics
Total active translations: 2 (0 static, 2 dynamic; 2 extended)
Outside interfaces: GigabitEthernet0/0/0
Inside interfaces: GigabitEthernet0/0/1
Hits: 1420  Misses: 12
CEF Translated packets: 1420, CEF Punts: 0

! Vaciar la tabla de traducciones dinámicas
Router# clear ip nat translation *
```

## Variantes Avanzadas Evaluadas en Examen: Pool Overload y Static PAT

### 1. PAT usando un Pool de Múltiples IPs Públicas
En salidas corporativas con miles de usuarios concurrentes, una sola IP pública podría agotar los ~65,535 puertos efímeros por destino. Combinar `pool` + `overload` distribuye las sesiones sobre un bloque entero de IPs públicas:

```cisco
Router(config)# ip nat pool CORP_POOL 203.0.113.20 203.0.113.23 netmask 255.255.255.248
Router(config)# access-list 10 permit 10.10.0.0 0.0.255.255
Router(config)# ip nat inside source list 10 pool CORP_POOL overload
```

### 2. Port Forwarding (Static PAT) para Publicar Servicios Puntuales
Cuando solo dispones de una IP pública en `Gi0/0/0` pero necesitas publicar un servidor web interno (`192.168.1.10:8080`) y un servidor SSH distinto (`192.168.1.20:22`), puedes mapear puertos individuales:

```cisco
Router(config)# ip nat inside source static tcp 192.168.1.10 8080 interface GigabitEthernet0/0/0 443
Router(config)# ip nat inside source static tcp 192.168.1.20 22 203.0.113.10 2222
```

### 3. Orden de Operaciones en Cisco IOS (Routing vs NAT)
Comprender el orden en que el router evalúa **ACLs, Routing y NAT** evita horas de troubleshooting:
- **Tráfico `Inside -> Outside` (saliente):** Primero valida ACL de entrada → **Consulta tabla de enrutamiento** (por eso debe existir ruta hacia Internet antes de traducir) → **Aplica NAT (Inside Local → Inside Global)** → ACL de salida.
- **Tráfico `Outside -> Inside` (retorno/entrante):** Primero **Aplica traducción inversa NAT (Inside Global → Inside Local)** → Consulta tabla de enrutamiento hacia la IP privada real → ACL de salida hacia LAN.

## Errores comunes

- **Olvidar declarar 'ip nat inside' o 'ip nat outside'**: Si falta este comando en alguna interfaz, el router enruta los paquetes con su IP privada intacta hacia el proveedor, donde son descartados por no ser enrutables en Internet.
- **Olvidar la palabra clave 'overload'**: Si se omite `overload` al usar un pool, el primer host toma la IP pública y los demás quedan sin conexión una vez que las IPs del pool se agotan.
- **Tráfico no contemplado en la ACL**: Si un usuario tiene la IP `192.168.2.10` pero la ACL solo permite `192.168.1.0/24`, sus paquetes no coinciden con la regla NAT y salen sin traducir.

## Checklist antes de avanzar

- [ ] Domina las definiciones de Inside Local, Inside Global, Outside Local y Outside Global.
- [ ] Conoce la diferencia práctica entre NAT estático, NAT dinámico y PAT.
- [ ] Sabe cómo configurar PAT utilizando `interface <if> overload`.
- [ ] Sabe inspeccionar las sesiones activas con `show ip nat translations`.
