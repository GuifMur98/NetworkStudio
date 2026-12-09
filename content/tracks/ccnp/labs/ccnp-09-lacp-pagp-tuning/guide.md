# EtherChannel LACP: load-balancing y fast-rate

## Objetivos
- Configurar un enlace agregado EtherChannel mediante LACP (`802.3ad`) en modo activo entre `SW1` y `SW2`.
- Ajustar el algoritmo global de balanceo de carga (`port-channel load-balance`) para distribuir flujos según IP de origen y destino.
- Reducir los temporizadores LACP a modo rápido (`lacp rate fast`) para acelerar la detección de fallos por enlace.
- Verificar el estado operativo del Port-Channel (`Po1`) y la participación activa de sus interfaces miembro.

## Topología
```text
+-------+  Gi0/0 ---- Gi0/0  +-------+
|  SW1  |====================|  SW2  |
|vios-l2|  Gi0/1 ---- Gi0/1  |vios-l2|
+-------+      Po1 (LACP)    +-------+
```

## Direccionamiento
| Dispositivo | Interfaz / SVI | Dirección IP / Máscara | Función |
| :--- | :--- | :--- | :--- |
| SW1 | Gi0/0 - Gi0/1 (Po1) | Trunk / LACP | Enlace agregado hacia SW2 |
| SW1 | Lo0 / SVI gestión | `10.9.1.1/30` | Identificador y gestión local |
| SW2 | Gi0/0 - Gi0/1 (Po1) | Trunk / LACP | Enlace agregado hacia SW1 |
| SW2 | Lo0 / SVI gestión | `10.9.2.1/30` | Identificador y gestión remota |

## Tareas
1. Configura las interfaces `Gi0/0` y `Gi0/1` en ambos switches (`SW1` y `SW2`) con encapsulación `dot1q` y modo `trunk` coherente antes de formar el bundle.
2. Agrega `Gi0/0` y `Gi0/1` al `channel-group 1` utilizando negociación LACP activa en ambos extremos.
3. Habilita `lacp rate fast` en las interfaces miembro de ambos switches para enviar LACPDU cada 1 segundo en lugar de cada 30 segundos.
4. Ajusta el método global de balanceo de carga de EtherChannel a `src-dst-ip` para mejorar la distribución de flujos L3 sobre `Po1`.
5. Configura las interfaces de gestión/Loopback según la tabla de direccionamiento y comprueba la estabilidad del enlace agregado.

## Verificación
- Ejecuta `show etherchannel summary` en `SW1` y confirma que `Po1` aparece con estado `SU` (Layer 2, In Use) y sus puertos `Gi0/0` y `Gi0/1` marcados con `(P)`.
- Verifica el temporizador rápido con `show lacp internal` y confirma la tasa `Fast` (1s).
- Comprueba el algoritmo de distribución activo con `show etherchannel load-balance`.

## Preguntas de repaso
1. **¿Qué diferencia existe entre `lacp rate normal` y `lacp rate fast`?**  
   En modo normal, las LACPDU se envían cada 30 segundos (timeout de 90 s); en modo `fast`, se envían cada 1 segundo (timeout de 3 s), acelerando la detección de pérdida unidireccional o de peer.
2. **¿Por qué ambos extremos deben coincidir en parámetros L2 antes de integrarse al Port-Channel?**  
   Velocidad, dúplex, modo trunk/access, VLAN nativa y VLANs permitidas deben ser idénticas; de lo contrario, los puertos quedan en estado `standalone` (`I`) o `suspended` (`s`).
3. **¿Cuándo conviene usar `src-dst-ip` frente a `src-mac` en EtherChannel?**  
   Cuando el tráfico atraviesa un router (misma MAC de next-hop para múltiples flujos), `src-dst-ip` evita que todos los paquetes hacia el router usen un único enlace físico.
