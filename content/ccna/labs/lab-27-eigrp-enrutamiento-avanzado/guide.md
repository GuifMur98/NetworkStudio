# EIGRP: Algoritmo DUAL, métrica y balanceo de carga desigual

## Objetivos

- Habilitar y configurar EIGRP en el Sistema Autónomo 100 con desactivación de auto-summary.
- Analizar la tabla de topología de EIGRP: identificar Sucesor (Successor), Sucesor Factible (Feasible Successor), Distancia Factible (FD) y Distancia Reportada (RD).
- Modificar el retardo de interfaz (`delay`) para alterar métricas compuestas sin romper la adyacencia.
- Configurar balanceo de carga desigual mediante el comando `variance`.
- Aplicar sumarización manual de prefijos en la interfaz de salida con `ip summary-address eigrp`.
- Verificar la operación y convergencia del protocolo mediante comandos EXEC de Cisco IOS.

---

## Topología

```text
                  [ R2 (AS 100) ]
                   /            \
          Gi0/0   /              \   Gi0/1
                 /                \
        [ R1 (AS 100) ] ======== [ R3 (AS 100) ]
                      Gi0/1       Gi0/1
                    (delay 2000)
```

---

## Direccionamiento IP

| Dispositivo | Interfaz | Dirección IP | Máscara | Función |
| :--- | :--- | :--- | :--- | :--- |
| **R1** | Gi0/0 | `10.12.0.1` | `255.255.255.252` (/30) | Enlace R1-R2 |
| **R1** | Gi0/1 | `10.13.0.1` | `255.255.255.252` (/30) | Enlace R1-R3 (Retardo 20000 µs) |
| **R1** | Loopback0 | `192.168.10.1` | `255.255.255.0` (/24) | Red LAN A |
| **R1** | Loopback1 | `192.168.11.1` | `255.255.255.0` (/24) | Red LAN B (Sumarizada) |
| **R2** | Gi0/0 | `10.12.0.2` | `255.255.255.252` (/30) | Enlace R1-R2 |
| **R2** | Gi0/1 | `10.23.0.1` | `255.255.255.252` (/30) | Enlace R2-R3 |
| **R2** | Loopback0 | `192.168.20.1` | `255.255.255.0` (/24) | Red LAN R2 |
| **R3** | Gi0/0 | `10.23.0.2` | `255.255.255.252` (/30) | Enlace R2-R3 |
| **R3** | Gi0/1 | `10.13.0.2` | `255.255.255.252` (/30) | Enlace R1-R3 |
| **R3** | Loopback0 | `192.168.30.1` | `255.255.255.0` (/24) | Red LAN R3 |

---

## Tareas

### Tarea 1 — Configuración básica de interfaces
1. Configura los nombres de host (`R1`, `R2`, `R3`).
2. Configura las direcciones IPv4 y levanta (`no shutdown`) todas las interfaces físicas y Loopback según la tabla.

### Tarea 2 — Configuración del proceso EIGRP AS 100
1. En los tres routers, inicia el proceso con: `router eigrp 100`.
2. Desactiva la sumarización automática con: `no auto-summary`.
3. Declara las redes correspondientes con sus comodines (wildcard masks):
   - En **R1**: `network 10.12.0.0 0.0.0.3`, `network 10.13.0.0 0.0.0.3`, `network 192.168.10.0 0.0.0.255`, `network 192.168.11.0 0.0.0.255`.
   - En **R2**: `network 10.12.0.0 0.0.0.3`, `network 10.23.0.0 0.0.0.3`, `network 192.168.20.0 0.0.0.255`.
   - En **R3**: `network 10.23.0.0 0.0.0.3`, `network 10.13.0.0 0.0.0.3`, `network 192.168.30.0 0.0.0.255`.
4. Protege las interfaces LAN configurando `passive-interface Loopback0` (y `Loopback1` en R1).

### Tarea 3 — Ajuste de retardo y verificación de DUAL
1. En **R1**, ingresa a la interfaz `GigabitEthernet0/1` y ajusta el retardo:
   ```cisco
   R1(config)# interface GigabitEthernet0/1
   R1(config-if)# delay 2000
   ```
2. Ejecuta `show ip eigrp topology` en R1. Observa cómo el camino a través de R2 se convierte en Sucesor y el camino directo a través de R3 se convierte en Sucesor Factible (cumple $RD < FD$).

### Tarea 4 — Balanceo de carga desigual (Unequal-Cost Load Balancing)
1. En el proceso EIGRP de R1, configura:
   ```cisco
   R1(config)# router eigrp 100
   R1(config-router)# variance 2
   ```
2. Ejecuta `show ip route eigrp` en R1. Verifica que hacia la red `192.168.30.0/24` ahora se instalaron dos caminos simultáneos con métricas diferentes.

### Tarea 5 — Sumarización manual hacia R2
1. En la interfaz `GigabitEthernet0/0` de R1, genera una ruta sumarizada `/16` que agrupe `192.168.10.0/24` y `192.168.11.0/24`:
   ```cisco
   R1(config)# interface GigabitEthernet0/0
   R1(config-if)# ip summary-address eigrp 100 192.168.0.0 255.255.0.0
   ```
2. Ve a **R2** y ejecuta `show ip route eigrp`. Comprueba que recibe `192.168.0.0/16` en lugar de las subredes individuales `/24`.

## Verificación

- `show ip eigrp neighbors` en R1, R2 y R3 para confirmar que los vecinos están adyacentes y el tiempo de Hold es estable.
- `show ip eigrp topology` en R1 para validar que para `192.168.30.0/24` existe 1 Sucesor y 1 Sucesor Factible.
- `show ip route eigrp` en R1 para confirmar que ambas rutas hacia `192.168.30.0/24` están activas gracias a `variance 2`.
- `show ip route eigrp` en R2 para confirmar la ruta sumarizada `192.168.0.0/16`.

## Preguntas de repaso

1. **¿Qué requisito debe cumplirse para que una ruta alternativa sea considerada Sucesor Factible (Feasible Successor) en DUAL?**
   *Su Distancia Reportada (RD/AD) por el vecino debe ser estrictamente menor que la Distancia Factible (FD) del Sucesor actual (`RD < FD`), lo cual garantiza un camino libre de bucles.*
2. **¿Cómo afecta `delay 2000` en `Gi0/1` a la métrica compuesta de EIGRP?**
   *En Cisco IOS el comando `delay` se expresa en decenas de microsegundos (`2000` equivale a `20 000 µs`), incrementando el componente de retardo total de la ruta y permitiendo diferenciar el FD entre rutas.*
3. **¿Qué efecto tiene configurar `variance 2` en EIGRP?**
   *Permite instalar en la tabla de enrutamiento rutas de Sucesores Factibles cuya métrica sea menor o igual que `2 × FD` del Sucesor, habilitando balanceo de carga con costo desigual.*
4. **¿Qué ruta de protección crea automáticamente el router al configurar `ip summary-address eigrp`?**
   *Instala una ruta sumarizada apuntando a `Null0` en su propia tabla de rutas para descartar paquetes hacia subredes no existentes dentro del bloque resumido y evitar bucles.*
