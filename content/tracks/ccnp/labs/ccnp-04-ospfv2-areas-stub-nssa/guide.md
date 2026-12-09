# OSPFv2 y OSPFv3: áreas Stub, NSSA, resúmenes y filtros

## Objetivos

- Diseñar un dominio OSPF multiárea segmentando el acceso en un área **Totally Stubby** (`Area 10`) y un área **NSSA** (*Not-So-Stubby Area*, `Area 20`).
- Aplicar sumarización interárea en el ABR mediante `area range` para compactar la tabla LSDB y de enrutamiento.
- Filtrar prefijos específicos entre áreas en el ABR usando `area filter-list prefix`.
- Comprobar los tipos de LSA permitidos en cada tipo de área (LSA Tipo 1, 2, 3, 4, 5 y 7).

## Topología

```text
   [ R1 (Stub Area 10) ] --- Gi0/0 --- Gi0/0 [ R2 (ABR Area 0/10) ] --- Gi0/1 --- Gi0/0 [ R3 (ABR Area 0/20 NSSA) ]
```

- **R1 (`vios-l3`)**: Router interno en `Area 10` (configurada como *Stub* / *Totally Stubby*). Conectado a `R2` por `Gi0/0` (el enlace `Gi0/1` hacia `R3` permanece apagado para preservar el aislamiento estricto de `Area 10`).
- **R2 (`vios-l3`)**: *Area Border Router (ABR)* entre `Area 10` (`Gi0/0`) y el backbone `Area 0` (`Gi0/1` y `Lo0`).
- **R3 (`vios-l3`)**: Router conectado a `Area 0` por `Gi0/0` y ABR hacia `Area 20 NSSA` (en sus redes de borde `Lo1` y `Lo2` redistribuidas como rutas externas Tipo-7).

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Área OSPF / Rol |
|---|---|---|---|
| R1 | Lo0 | 10.4.1.1/30 | `Area 10` (Stub) |
| R1 | Lo1 | 10.10.1.1/24 | `Area 10` (prefijo a sumarizar) |
| R1 | Lo2 | 10.10.2.1/24 | `Area 10` (prefijo a sumarizar) |
| R1 | Gi0/0 | 10.4.12.1/30 | `Area 10` hacia R2 |
| R2 | Lo0 | 10.4.2.1/30 | `Area 0` (Router-ID ABR) |
| R2 | Gi0/0 | 10.4.12.2/30 | `Area 10` hacia R1 |
| R2 | Gi0/1 | 10.4.23.1/30 | `Area 0` hacia R3 |
| R3 | Lo0 | 10.4.3.1/30 | `Area 0` (Router-ID) |
| R3 | Lo1 | 10.20.1.1/24 | `Area 20` (NSSA) |
| R3 | Lo2 | 172.16.20.1/24 | Redistribuida en `Area 20` (LSA Tipo 7) |
| R3 | Gi0/0 | 10.4.23.2/30 | `Area 0` hacia R2 |

## Tareas

1. **Direccionamiento IP y diseño de áreas en OSPF**:
   - Configura las interfaces físicas y `Loopback` de `R1`, `R2` y `R3` según la tabla de direccionamiento (dejando `Gi0/1` de `R1` y `R3` en `shutdown`).
   - Activa `router ospf 1` asignando `Area 10` entre `R1` y `R2`, `Area 0` entre `R2` y `R3` (con `Lo0` de `R2` y `R3` en `Area 0`), y `Area 20` en `Lo1` de `R3`.

2. **Configuración de áreas Totally Stubby, NSSA, sumarización y filtrado**:
   - Configura `Area 10` como `stub` en `R1` y como `stub no-summary` (*Totally Stubby*) en el ABR `R2`.
   - Configura `Area 20` como `nssa` en `R3` y redistribuye `Lo2` (`172.16.20.0/24`) mediante un `route-map` para generar un LSA Tipo 7 traducido a Tipo 5 hacia `Area 0`.
   - En el ABR `R2`, resume los prefijos `10.10.0.0/16` de `Area 10` hacia `Area 0` con `area 10 range 10.10.0.0 255.255.0.0` y filtra el prefijo `10.4.1.0/30` (o un prefijo específico de prueba) con `area 10 filter-list prefix`.

3. **Verificación de tipos de área, LSDB y enrutamiento**:
   - Inspecciona `show ip ospf` en `R2` para confirmar la configuración `Stub` y `no summary LSA`.
   - Valida en `R1` la presencia de la ruta por defecto interárea (`O*IA 0.0.0.0/0`) y la ausencia de LSA Tipo 3/4/5 de detalle.
   - Confirma en `R3` el LSA Tipo 7 en la base de datos de `Area 20` y en `R2` su traducción a LSA Tipo 5 en `Area 0`.

## Verificación

- `show ip ospf` en `R2` debe mostrar `Area 10` como `It is a stub area, no summary LSA`.
- `show ip ospf database` en `R1` debe mostrar únicamente LSA Tipo 1, Tipo 2 y un único LSA Tipo 3 para `0.0.0.0`.
- `show ip route ospf` en `R3` debe mostrar el resumen `O IA 10.10.0.0/16` en lugar de las subredes `/24` individuales.
- `show ip ospf database nssa-external` en `R3` debe listar el prefijo `172.16.20.0` como LSA Tipo 7.

## Preguntas de repaso

1. **¿Qué diferencia práctica existe entre un área `Stub` estándar y un área `Totally Stubby` (`stub no-summary`)?**
   *Un área Stub bloquea los LSA Tipo 4 y Tipo 5 externos e inyecta una ruta por defecto `0.0.0.0/0`; un área Totally Stubby bloquea además los LSA Tipo 3 interárea, dejando únicamente la ruta por defecto hacia el ABR.*
2. **¿Por qué los routers dentro de un mismo área Stub deben coincidir en la bandera de Stub (flag `E=0`)?**
   *Porque el bit `E` forma parte de los paquetes Hello de OSPF; si un router tiene `area 10 stub` y su vecino no, la adyacencia nunca pasará del estado `INIT/2WAY` a `FULL`.*
3. **¿Qué función cumple el bit `P` (*Propagate*) en un LSA Tipo 7 generado dentro de un área NSSA?**
   *Indica al ABR del área NSSA (el router con el `Router-ID` más alto si hay varios) que debe traducir ese LSA Tipo 7 a un LSA Tipo 5 al propagarlo hacia el backbone `Area 0`.*
4. **¿Qué comando se utiliza para resumir rutas de un área hacia otra en un ABR frente al comando para resumir rutas externas en un ASBR?**
   *En el ABR se emplea `area <id> range <red> <máscara>`, mientras que en el ASBR se utiliza `summary-address <red> <máscara>`.*
