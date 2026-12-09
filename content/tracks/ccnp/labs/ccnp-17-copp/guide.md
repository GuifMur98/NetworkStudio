# Control Plane Policing (CoPP) contra saturación CPU

## Objetivos
- Proteger la CPU del plano de control en `R1` frente a tormentas de paquetes o ataques de denegación de servicio.
- Clasificar el tráfico legítimo de enrutamiento (OSPF y BGP) mediante listas de acceso extendidas y `class-map`.
- Configurar un `policy-map` con limitación de tasa (`police`) para controlar el volumen admitido hacia la CPU.
- Aplicar la política CoPP sobre el plano de control (`control-plane`) y validar los contadores de conformidad y exceso.

## Topología
```text
          +-------+
          |  R2   |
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
| R1 | Gi0/0 / Lo0 | `10.17.1.1/30` | Router protegido con política `PM-COPP` |
| R2 | Gi0/0 / Lo0 | `10.17.2.1/30` | Peer OSPF/BGP y tráfico de prueba |
| R3 | Gi0/0 / Lo0 | `10.17.3.1/30` | Generador de tráfico hacia el plano de control |

## Tareas
1. Configura el direccionamiento IP base y Loopbacks en `R1`, `R2` y `R3` con conectividad básica entre ellos.
2. En `R1`, define la ACL extendida `ACL-ROUTING` permitiendo protocolos de control críticos (`ospf` y `tcp eq bgp`) y una ACL adicional `ACL-MGMT` para SSH/ICMP si deseas granularidad.
3. Crea el `class-map CM-ROUTING` asociando `ACL-ROUTING` y un `policy-map PM-COPP` con `police 500000` (`conform-action transmit exceed-action transmit` para no botar sesiones válidas en ráfagas iniciales).
4. Aplica `PM-COPP` en sentido `input` dentro del contexto `control-plane`.
5. Verifica que las políticas están activas sobre la CPU y evalúa los contadores de paquetes conformes/excedidos.

## Verificación
- Ejecuta `show policy-map control-plane` en `R1` y verifica la presencia de `PM-COPP` junto con la clase `CM-ROUTING`.
- Comprueba con `show processes cpu sorted` que la utilización de CPU en `R1` permanece estable.

## Preguntas de repaso
1. **¿Qué tráfico atraviesa la interfaz lógica `control-plane` de un router Cisco?**  
   Todo paquete destinado directamente al router o que requiere procesamiento por CPU (OSPF, BGP, ARP, ICMP hacia interfaces locales, SSH, SNMP, paquetes con TTL=1), sin incluir el tráfico de tránsito conmutado por CEF.
2. **¿Por qué en `CM-ROUTING` se suele usar `exceed-action transmit` o un límite generoso en pruebas iniciales?**  
   Para evitar descartar paquetes legítimos de adyacencias BGP/OSPF durante la fase de monitoreo; una vez medido el tráfico real, se ajusta el CIR y se cambia a `drop`.
3. **¿En qué orden procesa CoPP las clases dentro del `policy-map`?**  
   Se evalúan secuencialmente de arriba hacia abajo hasta el primer `class-map` coincidente; el tráfico no clasificado recae en `class-default`.
