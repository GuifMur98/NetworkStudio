# Telemetría con Flexible NetFlow v9

## Objetivos
- Diseñar un `flow record` personalizado seleccionando campos clave (`match`) y contadores de métricas (`collect`).
- Configurar un `flow exporter` utilizando NetFlow v9 hacia un colector remoto por puerto UDP `9995`.
- Vincular registro y exportador dentro de un `flow monitor` y aplicarlo en una interfaz física para inspección de tráfico.
- Validar la caché de flujos locales y estadísticas de exportación en el router.

## Topología
```text
          +-------+
          |  R2   | (Colector 10.1.12.2)
          |vios-l3|
          +-------+
         /         \
 Gi0/0  /           \ Gi0/0
+-------+           +-------+
|  R1   |===========|  R3   |
|vios-l3|   Gi0/1   |vios-l3|
+-------+           +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol |
| :--- | :--- | :--- | :--- |
| R1 | Gi0/0 / Lo0 | `10.15.1.1/30` | Exportador Flexible NetFlow (`FLOW-MON-1`) |
| R2 | Gi0/0 / Lo0 | `10.15.2.1/30` | Colector destino (`10.1.12.2:9995`) |
| R3 | Gi0/0 / Lo0 | `10.15.3.1/30` | Generador de tráfico hacia R1/R2 |

## Tareas
1. Configura las direcciones IP de enlace y Loopbacks en `R1`, `R2` y `R3` asegurando conectividad hacia el colector `10.1.12.2`.
2. En `R1`, crea el `flow record REC-V4` capturando (`match`) IP origen, IP destino y puerto de transporte destino, y recolectando (`collect`) contadores de bytes y paquetes.
3. Crea el `flow exporter EXP-COLLECTOR` apuntando a `10.1.12.2` por `transport udp 9995` con formato NetFlow v9.
4. Define `flow monitor FLOW-MON-1` asociando `REC-V4` y `EXP-COLLECTOR`, y aplícalo en `input` sobre `Gi0/0` de `R1`.
5. Genera tráfico ICMP/TCP desde `R3` hacia `R2` pasando por `R1` y verifica los flujos registrados en la caché.

## Verificación
- Ejecuta `show flow monitor` en `R1` y confirma que `FLOW-MON-1` referencia a `REC-V4` y `EXP-COLLECTOR`.
- Ejecuta `show flow monitor FLOW-MON-1 cache` para visualizar las tuplas de flujo activas y contadores acumulados.
- Ejecuta `show flow exporter EXP-COLLECTOR statistics` para verificar el envío de plantillas y datagramas UDP.

## Preguntas de repaso
1. **¿Qué diferencia hay entre los comandos `match` y `collect` dentro de un `flow record`?**  
   Los campos `match` definen la clave única que agrupa los paquetes en un mismo flujo (si uno cambia, nace un nuevo flujo), mientras que los campos `collect` añaden métricas informativas o contadores acumulados sin fragmentar la clave.
2. **¿Por qué NetFlow v9 requiere el envío periódico de `templates` al colector?**  
   Porque NetFlow v9 y IPFIX son extensibles y permiten formatos personalizados; el colector necesita recibir la plantilla de estructura para decodificar correctamente los registros de datos posteriores.
3. **¿Qué ventaja ofrece Flexible NetFlow frente al NetFlow clásico (`ip flow ingress`)?**  
   Permite definir múltiples monitores independientes por dirección, filtrar exactamente qué campos de L2/L3/L4 o aplicación capturar, y exportar hacia varios colectores simultáneamente.
