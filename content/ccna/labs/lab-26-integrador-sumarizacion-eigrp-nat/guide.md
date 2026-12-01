# Integrador 3: Sumarización de rutas y NAT Estático

## Objetivos

- Calcular la sumarización óptima de prefijos continuos (Supernetting).
- Configurar rutas estáticas sumarizadas para reducir el tamaño de la tabla de enrutamiento.
- Implementar NAT Estático (traducción biunívoca 1 a 1) para publicar servidores internos hacia la red pública.
- Combinar NAT Estático y PAT en el mismo router de borde.

## Topología

```text
[ INTERNAL-R2 (4 Loopbacks: 172.16.0.0/22) ] === [ HQ-EDGE ] === Gi0/0 (WAN) === [ ISP ]
                                                     |
                                            [ WEB-SERVER (NAT Estático) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| HQ-EDGE | Gi0/0 | 203.0.113.2/30 |
| HQ-EDGE | Gi0/1 | 10.0.12.1/30 |
| HQ-EDGE | Gi0/2 | 192.168.100.1/24 |
| ISP | Gi0/0 | 203.0.113.1/30 |
| WEB-SERVER | Eth0 | 192.168.100.50/24 |

## Tareas

### Tarea 1 — Sumarización de Rutas
1. Subredes en INTERNAL-R2:
   - 172.16.0.0/24 (00000000)
   - 172.16.1.0/24 (00000001)
   - 172.16.2.0/24 (00000010)
   - 172.16.3.0/24 (00000011)
2. Los primeros 22 bits son idénticos. Máscara sumarizada: `255.255.252.0` (/22).
3. En HQ-EDGE: `ip route 172.16.0.0 255.255.252.0 10.0.12.2`.

### Tarea 2 — Configuración de NAT Estático
1. En HQ-EDGE:
   - `ip nat inside source static 192.168.100.50 203.0.113.3`
   - Gi0/2: `ip nat inside`
   - Gi0/0: `ip nat outside`

## Verificación

- `show ip route` en HQ-EDGE confirmando la ruta sumarizada `172.16.0.0/22`.
- `show ip nat translations` confirmando la entrada estática permanente.

## Preguntas de repaso

1. ¿Cuál es la diferencia operativa entre NAT Estático y NAT Dinámico/PAT?
   *El NAT Estático crea una asignación fija bidireccional (los hosts externos pueden iniciar conexiones hacia el servidor interno).*
2. ¿Por qué es fundamental que las subredes sean contiguas para poder sumarizarse limpiamente?
   *Para evitar publicar espacio de direcciones que pertenece a otras partes de la red (*blackholing* o ruteo erróneo).*
3. ¿Qué máscara en notación decimal corresponde a un prefijo /22?
   *255.255.252.0 (salto de bloque de 4 en el tercer octeto).*
