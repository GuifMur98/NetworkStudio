# OSPF multiárea (ABR y rutas inter-área)

## Objetivos

- Diseñar una jerarquía OSPF de dos niveles con Área de Backbone (Área 0) y Área Estándar (Área 10).
- Configurar un Area Border Router (ABR) que interconecta ambas áreas.
- Interpretar la tabla de enrutamiento con rutas intra-área (`O`) y rutas inter-área (`O IA`).
- Examinar la base de datos de estado de enlace (LSDB) y los tipos de LSA 1, 2 y 3.

## Topología

```text
[ R1 (Área 0) ] === Gi0/0 (10.0.1.0/30) === [ R2-ABR ] === Gi0/1 (10.0.2.0/30) === [ R3 (Área 10) ]
  (Área 0)                                 (Área 0 / Área 10)                        (Área 10)
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Área OSPF |
|---|---|---|---|
| R1 | Gi0/0 | 10.0.1.1/30 | Área 0 |
| R1 | Lo0 | 172.16.1.1/24 | Área 0 |
| R2-ABR | Gi0/0 | 10.0.1.2/30 | Área 0 |
| R2-ABR | Lo0 | 172.16.2.1/24 | Área 0 |
| R2-ABR | Gi0/1 | 10.0.2.1/30 | Área 10 |
| R3 | Gi0/0 | 10.0.2.2/30 | Área 10 |
| R3 | Lo0 | 172.16.3.1/24 | Área 10 |

## Tareas

### Tarea 1 — Configuración de R1 (Área 0)
1. Router OSPF 1 con router-id 1.1.1.1.
2. Publica 10.0.1.0/30 y 172.16.1.0/24 en `area 0`.

### Tarea 2 — Configuración de R2-ABR
1. Router OSPF 1 con router-id 2.2.2.2.
2. Publica 10.0.1.0/30 y 172.16.2.0/24 en `area 0`.
3. Publica 10.0.2.0/30 en `area 10`.

### Tarea 3 — Configuración de R3 (Área 10)
1. Router OSPF 1 con router-id 3.3.3.3.
2. Publica 10.0.2.0/30 y 172.16.3.0/24 en `area 10`.

## Verificación

- En R2-ABR ejecuta `show ip ospf` y valida el mensaje: *"It is an area border router"*.
- En R1 ejecuta `show ip route ospf` y confirma que 172.16.3.0/24 aparece con el tag **O IA**.
- Ping desde R1 a 172.16.3.1 (Loopback de R3).

## Preguntas de repaso

1. ¿Qué es un ABR en OSPF?
   *Un router que tiene interfaces activas en al menos dos áreas distintas, una de las cuales obligatoriamente debe ser el Área 0.*
2. ¿Qué LSA se encarga de transportar la información de rutas entre áreas diferentes en OSPF?
   *El LSA Tipo 3 (Summary LSA), generado y propagado por los ABRs.*
3. ¿Por qué el diseño multiárea reduce el uso de memoria y CPU en los routers de una red de gran escala?
   *Porque los cambios de topología dentro de un área no provocan la reejecución completa del algoritmo SPF (Dijkstra) en las otras áreas.*
