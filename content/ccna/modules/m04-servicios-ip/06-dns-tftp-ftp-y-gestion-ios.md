---
title: "DNS, TFTP/FTP, Gestión de Imágenes Cisco IOS y Recuperación"
order: 6
duration: 45
objectives:
  - "Explicar la resolución de nombres DNS y configurar cliente/servidor DNS básico en Cisco IOS (Topic 4.3)."
  - "Diferenciar TFTP, FTP y SCP para respaldo de configuraciones y actualización segura de imágenes IOS (Topic 4.9)."
  - "Ejecutar la verificación de integridad criptográfica (MD5/SHA) y configurar variables de arranque 'boot system'."
examTopics: ["4.3", "4.9"]
lab: "lab-35-ssh-tftp-dns-gestion-ios"
quiz:
  - q: "¿Qué comando en modo de configuración global impide que un router Cisco pierda tiempo intentando traducir comandos mal escritos como nombres de dominio por DNS?"
    options:
      - "no ip domain-lookup"
      - "no ip routing"
      - "no ip dns server"
      - "service nagle"
    answer: 0
    explain: "Cuando se escribe un comando inválido en Cisco IOS, por defecto intenta resolverlo contra 255.255.255.255 por DNS (congelando la consola varios segundos). 'no ip domain-lookup' desactiva esa búsqueda."
  - q: "¿Por qué suele preferirse FTP o SCP frente a TFTP al transferir imágenes Cisco IOS de gran tamaño sobre enlaces WAN?"
    options:
      - "Porque TFTP usa UDP sin autenticación ni cifrado y tiene baja eficiencia en enlaces con latencia; FTP (TCP 20/21) ofrece autenticación y SCP (TCP 22) cifra además toda la transferencia."
      - "Porque TFTP requiere obligatoriamente certificados PKI X.509."
      - "Porque TFTP solo funciona en IPv6."
      - "Porque TFTP borra automáticamente la NVRAM."
    answer: 0
    explain: "TFTP (UDP 69) es ideal únicamente en LAN locales seguras por su simplicidad (sin usuario/clave); SCP sobre SSH (TCP 22) cifra usuario y datos."
  - q: "¿Qué valor hexadecimal estándar del registro de configuración (Configuration Register) indica a un router Cisco cargar IOS normalmente desde Flash y leer 'startup-config' de NVRAM?"
    options:
      - "0x2102"
      - "0x2142"
      - "0x2100"
      - "0x0000"
    answer: 0
    explain: "0x2102 es el registro normal de producción. El valor 0x2142 se utiliza temporalmente durante la recuperación de contraseñas para omitir el archivo startup-config."
  - q: "¿Qué comando verifica la suma de comprobación criptográfica de una nueva imagen IOS almacenada en Flash antes de reiniciar el dispositivo?"
    options:
      - "verify /md5 flash:<nombre_imagen.bin>"
      - "show flash:checksum"
      - "ping verify flash:"
      - "copy flash: null:"
    answer: 0
    explain: "El comando 'verify /md5' (o 'verify /sha512' en IOS-XE) calcula el hash de la imagen para confirmar que no sufrió corrupción durante la transferencia."
---

## Para qué sirve este tema

Mantener copias de seguridad periódicas de las configuraciones, resolver nombres de dispositivos de infraestructura sin depender de memoria humana y actualizar el sistema operativo **Cisco IOS / IOS-XE** sin corromper la memoria Flash son tareas críticas de operación diaria (**Day-2 Operations**) evaluadas en el dominio de Servicios IP. Asimismo, un administrador debe saber recuperar un router si se extravía la contraseña administrativa o falla la secuencia de arranque.

## 1. DNS en Redes Corporativas y en Cisco IOS

El protocolo **DNS (Domain Name System, UDP/TCP 53)** traduce nombres jerárquicos FQDN (`srv-web.empresa.local`) a direcciones IPv4 (**registro `A`**) o IPv6 (**registro `AAAA`**), además de manejar registros inversos **`PTR`** (IP a nombre), alias **`CNAME`** y servidores de correo **`MX`**. Las consultas convencionales de los clientes viajan por **UDP 53**, mientras que las transferencias de zona entre servidores DNS y respuestas superiores a 512 bytes (sin EDNS0) utilizan **TCP 53**.

En Cisco IOS, el router puede operar como cliente DNS (para hacer `ping` o `ssh` a nombres) o almacenar una tabla estática local de hosts:

```cisco
! Configurar cliente DNS en el router para que reconozca nombres FQDN
R1(config)# ip domain-lookup
R1(config)# ip name-server 8.8.8.8 1.1.1.1
R1(config)# ip domain-name empresa.local

! Entradas estáticas locales en el router (tienen prioridad antes que DNS externo)
R1(config)# ip host SRV-TFTP 192.168.10.50

! Buena práctica en consola de laboratorio si no hay servidor DNS accesible:
! R1(config)# no ip domain-lookup
```
El comando `no ip domain-lookup` evita que un error tipográfico en modo privilegiado (como escribir `shwo`) congele la sesión CLI durante varios segundos intentando resolver un nombre contra `255.255.255.255`.

## 2. Comparativa de Protocolos de Transferencia y Gestión IOS

Al respaldar configuraciones (`running-config`) o transferir imágenes `.bin` de cientos de megabytes hacia `flash:`, es fundamental escoger el protocolo adecuado según la red:

| Protocolo | Transporte / Puerto | Autenticación y Cifrado | Uso recomendado en Cisco IOS |
| :--- | :--- | :--- | :--- |
| **TFTP** | UDP `69` | Sin usuario ni cifrado | Transferencias rápidas dentro de LAN OOB aislada o desde entorno **ROMMON** |
| **FTP** | TCP `21` (control) / `20` (datos) | Usuario/clave (en texto plano) | Imágenes IOS grandes en redes internas donde se requiere mayor velocidad que TFTP |
| **SCP** | TCP `22` (sobre SSH) | Usuario/clave + **cifrado completo** | Estándar recomendado en producción sobre redes corporativas o enlaces WAN |
| **HTTP/HTTPS** | TCP `80` / `443` | Credenciales + TLS (HTTPS) | Gestión vía WebUI / RESTCONF y actualización de imágenes en IOS-XE |

```cisco
! Respaldar running-config hacia servidor TFTP o mediante SCP cifrado
R1# copy running-config tftp://192.168.10.50/R1-backup.cfg
R1# copy running-config scp://netadmin@192.168.10.50/R1-backup.cfg

! Descargar nueva imagen IOS desde servidor FTP/TFTP hacia Flash
R1# copy ftp://netadmin:Clave123@192.168.10.50/isr4300-universalk9.17.09.04a.SPA.bin flash:

! Verificar integridad criptográfica de la imagen antes de reiniciar
R1# verify /md5 flash:isr4300-universalk9.17.09.04a.SPA.bin

! Indicar explícitamente la nueva imagen de arranque y confirmar registro 0x2102
R1(config)# boot system flash:isr4300-universalk9.17.09.04a.SPA.bin
R1(config)# config-register 0x2102
R1(config)# end
R1# copy running-config startup-config
R1# reload
```

También es posible automatizar respaldos cada vez que el ingeniero guarda cambios utilizando el comando **`archive`**:
```cisco
R1(config)# archive
R1(config-archive)# path scp://netadmin:Clave123@192.168.10.50/$h-cfg
R1(config-archive)# write-memory
```

## 3. Recuperación de Contraseña y Registro de Configuración (`0x2142`)

El **Configuration Register** (16 bits en formato hexadecimal) controla cómo arranca un router Cisco:
- **`0x2102`**: Modo normal de producción; carga la imagen IOS desde Flash y lee `startup-config` desde NVRAM.
- **`0x2142`**: Activa el bit `0x0040`, ordenando al router **ignorar el contenido de NVRAM** durante el arranque.
- **`0x2100`**: Detiene el arranque directamente en el monitor **ROMMON** (útil cuando la Flash no contiene imagen válida).

Si se extravía la contraseña de `enable` o consola:
1. Reiniciar el equipo y enviar la señal **`Break`** durante los primeros 60 segundos del POST para ingresar a `rommon 1 >`.
2. Ejecutar `confreg 0x2142` y luego `reset` (el router arranca sin cargar `startup-config`).
3. Responder `no` al asistente inicial, entrar en modo privilegiado (`enable`) y cargar manualmente la configuración previa en RAM: **`copy startup-config running-config`**.
4. Asignar la nueva clave (`enable secret <nueva_clave>`), asegurar que las interfaces administrables sigan `no shutdown`, restaurar **`config-register 0x2102`** y guardar con `copy running-config startup-config`.

## 4. Comandos Clave de Diagnóstico de Archivos y Sistema

```cisco
! Listar imágenes IOS disponibles y espacio libre en Flash
R1# dir flash:
R1# show flash:

! Comprobar el registro de arranque actual (debe ser 0x2102 en producción)
R1# show version | include register

! Inspeccionar caché DNS, entradas estáticas y servidores configurados
R1# show hosts
```

## Errores comunes

- **Ejecutar `copy running-config startup-config` tras arrancar con `0x2142` antes de copiar `startup-config` a `running-config`**: Sobrescribe la NVRAM con una configuración vacía, borrando rutas, VLANs e interfaces de producción.
- **Olvidar restaurar `config-register 0x2102`**: El router parecerá funcionar tras recuperar la clave, pero en el siguiente corte eléctrico volverá a ignorar `startup-config`.
- **No verificar espacio ni hash MD5/SHA antes de `reload`**: Reiniciar un router con una imagen IOS truncada por TFTP hace que el equipo caiga en `rommon >`.

## Checklist antes de avanzar

- [ ] Diferencio consultas DNS (UDP/TCP 53) y entiendo el efecto de `no ip domain-lookup`.
- [ ] Selecciono entre TFTP (UDP 69), FTP (TCP 20/21) y SCP (TCP 22) según el entorno de red.
- [ ] Ejecuto `verify /md5` y configuro `boot system` antes de reiniciar un equipo actualizado.
- [ ] Aplico en orden exacto la recuperación de contraseña con `0x2142` sin perder la configuración previa.
