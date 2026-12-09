# Espejado de tráfico con SPAN y RSPAN

## Objetivos
- Configurar una VLAN dedicada para tráfico de monitoreo remoto (`remote-span`) entre `SW1` y `SW2`.
- Crear una sesión SPAN de origen (`monitor session 1`) en `SW1` para replicar el tráfico de `Gi0/0` hacia la VLAN RSPAN.
- Configurar la sesión destino en `SW2` para entregar las tramas espejadas hacia el puerto del analizador IDS/Wireshark.
- Validar el estado administrativo y operativo de la sesión de monitoreo y el paso de la VLAN RSPAN por los trunks.

## Topología
```text
+-------+  Gi0/0 ---- Gi0/0  +-------+
|  SW1  |====================|  SW2  |---> [Analizador Gi0/2]
|vios-l2|  Gi0/1 ---- Gi0/1  |vios-l2|
+-------+   Trunk VLAN 900   +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / VLAN | Rol en monitoreo |
| :--- | :--- | :--- | :--- |
| SW1 | Gi0/0 / Lo0 | `10.16.1.1/30` | Origen de tráfico espejado (`source interface Gi0/0`) |
| SW1 | VLAN 900 | `remote-span` | VLAN de transporte RSPAN |
| SW2 | Gi0/0 / Lo0 | `10.16.2.1/30` | Switch destino con sesión hacia analizador |
| SW2 | Gi0/2 | Puerto destino SPAN | Conectado a sonda / analizador de paquetes |

## Tareas
1. Crea la VLAN `900` en ambos switches (`SW1` y `SW2`) y márcala explícitamente con el comando `remote-span`.
2. Configura los enlaces inter-switch como `trunk` permitiendo explícitamente el paso de la VLAN `900`.
3. En `SW1`, define `monitor session 1 source interface Gi0/0` y establece como destino `remote vlan 900`.
4. En `SW2`, configura la sesión RSPAN receptora (`source remote vlan 900` hacia `destination interface Gi0/2`).
5. Verifica que `Session 1` figura activa en ambos switches sin afectar el reenvío normal del puerto origen.

## Verificación
- Ejecuta `show monitor session 1` en `SW1` para confirmar `Session 1`, el tipo `Remote Source Session`, el puerto origen `Gi0/0` y la VLAN destino `900`.
- Ejecuta `show vlan id 900` para comprobar el atributo `Remote SPAN VLAN` habilitado.

## Preguntas de repaso
1. **¿Por qué se desactiva el aprendizaje de direcciones MAC en una VLAN configurada como `remote-span`?**  
   Para evitar que los switches intermedios inunden la tabla CAM con direcciones MAC duplicadas de tramas replicadas, tratando la VLAN RSPAN únicamente como un bus de difusión unidireccional de monitoreo.
2. **¿Qué diferencia práctica existe entre SPAN local, RSPAN y ERSPAN?**  
   SPAN local replica dentro del mismo switch; RSPAN transporta el tráfico espejado a través de una VLAN L2 dedicada por trunks; y ERSPAN encapsula el tráfico espejado sobre GRE/IP para cruzar redes L3.
3. **¿El puerto `destination` de una sesión SPAN participa en el envío normal de datos o Spanning Tree?**  
   No; por defecto un puerto destino SPAN solo transmite copias de monitoreo y bloquea tráfico entrante normal salvo que se habilite `ingress` explícitamente.
