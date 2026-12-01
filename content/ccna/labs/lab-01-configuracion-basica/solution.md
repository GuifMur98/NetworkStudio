# Solución — Configuración básica

## R1

```text
enable
configure terminal
hostname R1
enable secret class
service password-encryption
banner motd #Acceso autorizado solo a personal de red#
line console 0
 password cisco
 login
 exit
line vty 0 4
 password cisco
 login
 exit
interface GigabitEthernet0/0
 description Enlace a SW1
 ip address 192.168.10.1 255.255.255.0
 no shutdown
 exit
end
copy running-config startup-config
```

`enable secret` guarda un hash MD5 (o scrypt en versiones nuevas) y tiene prioridad sobre
`enable password`. `service password-encryption` cifra las contraseñas en texto claro del archivo de
configuración, pero no las convierte en un hash seguro: sigue siendo reversible.

## SW1

```text
enable
configure terminal
hostname SW1
enable secret class
service password-encryption
line console 0
 password cisco
 login
 exit
line vty 0 4
 password cisco
 login
 exit
interface range GigabitEthernet0/0 - 1
 no shutdown
 exit
end
copy running-config startup-config
```

## PC1

```text
ip 192.168.10.10 255.255.255.0 192.168.10.1
save
```

## Por qué cumple

- R1 tiene una interfaz en la subred 192.168.10.0/24 y es el gateway de PC1.
- SW1 solo conmuta en capa 2; su tabla MAC aprende las MAC de R1 y PC1.
- PC1 tiene IP, máscara y gateway coherentes, por lo que el ping llega a R1 y vuelve.
- La configuración se guardó en NVRAM con `copy running-config startup-config`.
