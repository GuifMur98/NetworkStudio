# Rutas Estáticas Flotantes y Conmutación con IP SLA

## Objetivos
- Configurar conmutación por falla (Failover) entre dos proveedores utilizando Distancia Administrativa personalizada.
- Configurar sondas ICMP mediante **IP SLA** y asociarlas a objetos **Track** en la tabla de enrutamiento.

## Topología
```text
 [ ISP-PRIMARIO (8.8.8.8) ]          [ ISP-BACKUP (1.1.1.1) ]
           \ Gi0/0                            / Gi0/0
            \ (10.1.0.0/30)    (10.2.0.0/30) /
             +------- [ R1-BRANCH ] --------+
                      Lo0: 192.168.10.1/24
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara |
| :--- | :--- | :--- |
| R1-BRANCH | Gi0/0 | 10.1.0.2/30 |
| R1-BRANCH | Gi0/1 | 10.2.0.2/30 |
| R1-BRANCH | Loopback0 | 192.168.10.1/24 |
| ISP-PRIMARIO | Gi0/0 | 10.1.0.1/30 |
| ISP-PRIMARIO | Loopback0 | 8.8.8.8/32 |
| ISP-BACKUP | Gi0/0 | 10.2.0.1/30 |
| ISP-BACKUP | Loopback0 | 1.1.1.1/32 |

## Tareas
1. Configura las IPs en los tres routers y rutas estáticas de retorno en ambos ISP hacia `192.168.10.0/24`.
2. Configura la sonda IP SLA 1 hacia `8.8.8.8` y prográmala `life forever start-time now`.
3. Crea `track 1 ip sla 1 reachability`.
4. Configura la ruta primaria monitoreada (`track 1`) y la ruta flotante de respaldo con distancia `250`.

## Verificación
- `show track 1` debe mostrar estado `Reachability is Up`.
- `show ip route static` muestra únicamente la ruta por `10.1.0.1` en estado normal; al ejecutar `shutdown` en `Lo0` de `ISP-PRIMARIO`, conmuta automáticamente hacia `10.2.0.1`.
