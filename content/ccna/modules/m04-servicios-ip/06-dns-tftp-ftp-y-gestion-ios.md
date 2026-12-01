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

Mantener copias de seguridad automáticas de las configuraciones y actualizar el sistema operativo **Cisco IOS / IOS-XE** sin corromper la memoria Flash son tareas críticas de operación diaria (**Day-2 Operations**) evaluadas en el dominio de Servicios IP.

## 1. DNS en Redes y en Cisco IOS

El protocolo **DNS (UDP/TCP 53)** traduce nombres FQDN legibles (`srv-web.empresa.local`) a direcciones IPv4 (`A` record) o IPv6 (`AAAA` record).

```cisco
! Configurar cliente DNS en el router para que reconozca nombres
R1(config)# ip domain-lookup
R1(config)# ip name-server 8.8.8.8 1.1.1.1
R1(config)# ip domain-name empresa.local

! Entradas estáticas locales en el router
R1(config)# ip host SRV-TFTP 192.168.10.50
```

## 2. Respaldo y Actualización vía TFTP / FTP / SCP

```cisco
! Respaldar startup-config hacia servidor TFTP en la red
R1# copy running-config tftp://192.168.10.50/R1-backup.cfg

! Descargar nueva imagen IOS desde servidor TFTP/FTP hacia Flash
R1# copy tftp://192.168.10.50/isr4300-universalk9.17.09.04a.SPA.bin flash:

! Verificar integridad de la imagen antes de reiniciar
R1# verify /md5 flash:isr4300-universalk9.17.09.04a.SPA.bin

! Indicar explícitamente la nueva imagen de arranque
R1(config)# boot system flash:isr4300-universalk9.17.09.04a.SPA.bin
R1(config)# config-register 0x2102
R1(config)# end
R1# write memory
R1# reload
```

## 3. Recuperación de Contraseña (`0x2142`)

Si se extravía la contraseña de `enable`:
1. Reiniciar el equipo y enviar señal `Break` durante los primeros 60s para entrar en `rommon 1>`.
2. Ejecutar `confreg 0x2142` y luego `reset` (omite `startup-config`).
3. Entrar en modo privilegiado, copiar `copy startup-config running-config` (**antes** de escribir nada para no perder la config!), asignar nuevo `enable secret`, restaurar `config-register 0x2102` y guardar con `write memory`.

## 4. Comandos Clave de Diagnóstico de Archivos y Sistema

```cisco
! Listar imágenes IOS disponibles y espacio libre en Flash
R1# dir flash:
R1# show flash:

! Comprobar el registro de arranque actual (debe ser 0x2102 en producción)
R1# show version | include register

! Inspeccionar caché DNS y servidores configurados
R1# show hosts
```
