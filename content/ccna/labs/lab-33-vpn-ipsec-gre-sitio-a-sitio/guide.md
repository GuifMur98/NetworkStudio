# VPN IPsec Sitio a Sitio con Túnel GRE Cifrado

## Objetivos
- Establecer conectividad WAN y crear un túnel GRE punto a punto (`Tunnel0`) capaz de transportar tráfico multicast OSPF.
- Proteger el túnel GRE con un perfil IPsec (IKE Fase 1 + ESP Fase 2) verificando paquetes encapsulados y descifrados.

## Topología
```text
           [ ISP-WAN (203.0.113.1 | 198.51.100.1) ]
               /                              \
       Gi0/0  /                                \  Gi0/0
             /                                  \
  [ HQ-R1 (10.10.1.0/24) ] ============== [ BR-R2 (10.20.1.0/24) ]
                        Tunnel0 (GRE + IPsec)
                         172.16.0.1 <-> .2
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara |
| :--- | :--- | :--- |
| HQ-R1 | Gi0/0 | 203.0.113.2/30 |
| HQ-R1 | Tunnel0 | 172.16.0.1/30 |
| HQ-R1 | Loopback0 | 10.10.1.1/24 |
| ISP-WAN | Gi0/0 / Gi0/1 | 203.0.113.1/30 · 198.51.100.1/30 |
| BR-R2 | Gi0/0 | 198.51.100.2/30 |
| BR-R2 | Tunnel0 | 172.16.0.2/30 |
| BR-R2 | Loopback0 | 10.20.1.1/24 |

## Tareas
1. Configura conectividad física hacia `ISP-WAN` y rutas por defecto en `HQ-R1` y `BR-R2`.
2. Crea la política IKE `crypto isakmp policy 10` (`encr aes 256`, `authentication pre-share`, `group 14`) y la llave compartida hacia la IP pública remota.
3. Crea `crypto ipsec transform-set TS_VPN esp-aes 256 esp-sha-hmac` en `mode transport` y el perfil `crypto ipsec profile PROF_VPN`.
4. Configura `interface Tunnel0` con `tunnel protection ipsec profile PROF_VPN` y levanta OSPF en `Tunnel0` y `Loopback0`.

## Verificación
- `show crypto isakmp sa` debe mostrar `QM_IDLE` en estado `ACTIVE`.
- `show crypto ipsec sa` confirma contadores crecientes en `#pkts encaps` y `#pkts decaps` tras hacer ping entre `10.10.1.1` y `10.20.1.1`.

## Preguntas de repaso

1. **¿Por qué se encapsula OSPF dentro de un túnel GRE antes de cifrarlo con IPsec?**
   *IPsec nativo en modo túnel no transporta paquetes multicast ni broadcast (como los Hellos `224.0.0.5` de OSPF); GRE encapsula el multicast en paquetes IP unicast punto a punto que luego IPsec cifra.*
2. **¿Qué diferencia hay entre `mode transport` y `mode tunnel` cuando se protege GRE con IPsec?**
   *En GRE sobre IPsec basta `mode transport` porque el paquete ya posee la cabecera IP externa del túnel GRE (`203.0.113.2 -> 198.51.100.2`), evitando añadir una cabecera IP adicional innecesaria.*
3. **¿Qué indica el estado `QM_IDLE` en `show crypto isakmp sa`?**
   *Indica que la negociación de IKE Fase 1 (ISAKMP SA) concluyó exitosamente y el canal de control cifrado está activo y listo para negociar Fase 2.*
4. **¿Qué demuestra el incremento simultáneo de `#pkts encaps` y `#pkts decaps` en `show crypto ipsec sa`?**
   *Confirma que el tráfico bidireccional entre `HQ-R1` y `BR-R2` está siendo cifrado y descifrado efectivamente mediante la Security Association ESP.*
