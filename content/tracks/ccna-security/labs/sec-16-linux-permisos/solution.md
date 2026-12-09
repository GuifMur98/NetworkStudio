# Solución — Servidores Linux: Permisos de archivos y ACLs

## Configuración completa

### SRV1 (`noble-linux`)

```bash
# Red base en SRV1
sudo ip addr add 192.168.60.10/24 dev ens3 2>/dev/null || true
sudo ip link set ens3 up
sudo ip route replace default via 192.168.60.1

# Creación de bóveda y archivo confidencial
sudo mkdir -p /opt/sec_vault
sudo touch /opt/sec_vault/llaves.conf

# Propiedad y permisos restrictivos (Least Privilege)
sudo chown root:root /opt/sec_vault /opt/sec_vault/llaves.conf
sudo chmod 750 /opt/sec_vault
sudo chmod 600 /opt/sec_vault/llaves.conf

# Verificación de permisos y ACLs POSIX
stat -c '%a %U:%G %n' /opt/sec_vault /opt/sec_vault/llaves.conf
ls -ld /opt/sec_vault /opt/sec_vault/llaves.conf
```

### R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.60.1 255.255.255.0
 no shutdown
exit
end
write memory
```

## Explicación técnica

El endurecimiento del sistema de archivos en Linux aplica el principio de mínimo privilegio separando permisos para propietario (`u`), grupo (`g`) y otros (`o`). Al asignar `chown root:root` y `chmod 750` (`rwxr-x---`) sobre `/opt/sec_vault`, únicamente `root` puede crear o eliminar archivos dentro del directorio, mientras que usuarios sin privilegios pertenecientes a `others` no pueden siquiera listar ni atravesar la ruta. De forma complementaria, `chmod 600` (`rw-------`) sobre `/opt/sec_vault/llaves.conf` impide que cuentas locales o demonios no privilegiados lean credenciales almacenadas allí. Incluso si se requiriera acceso puntual para un usuario de auditoría en el futuro, debería otorgarse mediante `setfacl -m u:auditor:r--` en lugar de relajar el modo octal global.

## Verificación esperada

```text
$ stat -c '%a' /opt/sec_vault/llaves.conf
600

$ stat -c '%a' /opt/sec_vault
750
```
