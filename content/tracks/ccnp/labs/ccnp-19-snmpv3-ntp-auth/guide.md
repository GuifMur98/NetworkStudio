# SNMPv3 AuthPriv (SHA/AES) y NTP con autenticación MD5

## Objetivos
- Configurar SNMPv3 en modo `AuthPriv` (`priv`) garantizando integridad mediante SHA-1 y confidencialidad mediante AES-128.
- Crear grupos y usuarios SNMPv3 (`GRP-NOC` y `nocuser`) restringiendo la gestión insegura de versiones anteriores.
- Configurar autenticación NTP mediante claves simétricas MD5 (`ntp authenticate` y `ntp trusted-key`).
- Validar la configuración de grupos SNMPv3 y el estado de sincronización/autenticación NTP.

## Topología
```text
          +-------+
          |  R2   | (Servidor NTP / NMS)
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
| R1 | Gi0/0 / Lo0 | `10.19.1.1/30` | Agente SNMPv3 y cliente NTP autenticado |
| R2 | Gi0/0 / Lo0 | `10.19.2.1/30` | Maestro NTP (`ntp master`) y estación NMS |
| R3 | Gi0/0 / Lo0 | `10.19.3.1/30` | Cliente NTP adicional |

## Tareas
1. Configura el direccionamiento IP base y Loopbacks en `R1`, `R2` y `R3` asegurando alcanzabilidad hacia `R2`.
2. En `R1`, crea el grupo SNMPv3 `GRP-NOC` con nivel de seguridad `priv` (`AuthPriv`).
3. Crea el usuario `nocuser` asociado a `GRP-NOC` con autenticación `sha` (`AuthPass123!`) y cifrado `aes 128` (`PrivPass123!`).
4. Habilita `ntp authenticate`, define la clave `1` con hash `md5 NtpSecretKey`, márcala como `ntp trusted-key 1` y apunta al servidor NTP `R2`.
5. En `R2`, habilita `ntp master` junto con la misma clave MD5 para completar la sincronización autenticada.

## Verificación
- Ejecuta `show snmp group` en `R1` para confirmar la presencia de `GRP-NOC` con modelo de seguridad `v3` y nivel `authPriv`.
- Ejecuta `show snmp user` para validar los algoritmos SHA y AES-128 configurados en `nocuser`.
- Ejecuta `show ntp status` en `R1` para comprobar el estado del reloj (`Clock is synchronized` o estado NTP activo).

## Preguntas de repaso
1. **¿Qué diferencias existen entre los niveles `noAuthNoPriv`, `authNoPriv` y `authPriv` en SNMPv3?**  
   `noAuthNoPriv` no autentica ni cifra; `authNoPriv` autentica paquetes con MD5/SHA sin cifrar la carga útil; y `authPriv` autentica y además cifra los datos mediante DES/3DES/AES.
2. **¿Por qué `ntp trusted-key` es obligatorio además de `ntp authentication-key`?**  
   Porque `authentication-key` solo almacena el secreto compartido; `ntp trusted-key` indica explícitamente al router qué ID de clave puede usarse para sincronizar el reloj del sistema.
3. **¿Qué beneficio aporta autenticar NTP en una red empresarial?**  
   Evita ataques de suplantación o desvío temporal (time-spoofing), fundamentales para mantener válidos certificados X.509, tokens Kerberos y correlación forense en Syslog.
