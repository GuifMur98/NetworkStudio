# Rutas estáticas, de siguiente salto y flotantes

## Objetivos

- Diferenciar entre rutas estáticas estándar y rutas estáticas flotantes (Floating Static Routes).
- Manipular la Distancia Administrativa (AD) para lograr redundancia con failover automático.
- Analizar cómo la tabla de enrutamiento instala y retira rutas según el estado de la interfaz.

## Topología

```text
[PC1] --- (Gi0/2) [   R1   ] ======= Gi0/0 (Principal / AD 1) ======= [   R2   ] (Gi0/2) --- [PC2]
                           ======= Gi0/1 (Flotante / AD 10)  =======
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Propósito |
|---|---|---|---|
| R1 | Gi0/0 | 10.0.12.1/30 | Enlace Primario |
| R1 | Gi0/1 | 10.0.21.1/30 | Enlace de Respaldo |
| R1 | Gi0/2 | 192.168.1.1/24 | LAN 1 Gateway |
| R2 | Gi0/0 | 10.0.12.2/30 | Enlace Primario |
| R2 | Gi0/1 | 10.0.21.2/30 | Enlace de Respaldo |
| R2 | Gi0/2 | 192.168.2.1/24 | LAN 2 Gateway |

## Tareas

### Tarea 1 — Configuración de R1
1. Asigna direccionamiento a Gi0/0, Gi0/1 y Gi0/2.
2. Configura la ruta primaria: `ip route 192.168.2.0 255.255.255.0 10.0.12.2`.
3. Configura la ruta flotante: `ip route 192.168.2.0 255.255.255.0 10.0.21.2 10`.

### Tarea 2 — Configuración de R2
1. Asigna direccionamiento en Gi0/0, Gi0/1 y Gi0/2.
2. Configura la ruta primaria: `ip route 192.168.1.0 255.255.255.0 10.0.12.1`.
3. Configura la ruta flotante: `ip route 192.168.1.0 255.255.255.0 10.0.21.1 10`.

### Tarea 3 — Prueba de Conmutación por Falla (Failover)
1. Comprueba conectividad con ping entre PC1 y PC2.
2. En R1 ejecuta: `interface Gi0/0` -> `shutdown`.
3. Ejecuta `show ip route static` y observa que la ruta con siguiente salto 10.0.21.2 y AD 10 entra en operación.
4. Vuelve a encender Gi0/0 (`no shutdown`) y comprueba que la ruta primaria prevalece nuevamente.

## Verificación

- `show ip route static` mostrando la ruta primaria activa.
- `show ip route 192.168.2.0` confirmando distancia administrativa 1.
- Ping continuo verificando la recuperación del enlace de respaldo.

## Preguntas de repaso

1. ¿Cuál es la Distancia Administrativa predeterminada de una ruta estática en Cisco IOS?
   *La distancia administrativa es 1.*
2. ¿Por qué una ruta estática flotante no se muestra en la tabla de enrutamiento mientras el enlace primario está activo?
   *Porque el router solo instala la ruta con la menor Distancia Administrativa hacia un mismo destino.*
3. ¿Qué ocurre si se apaga la interfaz de siguiente salto de una ruta estática?
   *El router detecta que la ruta no es recursable ni alcanzable y la remueve de la tabla de enrutamiento.*
