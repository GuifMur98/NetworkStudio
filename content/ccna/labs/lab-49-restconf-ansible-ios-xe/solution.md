# Solución — Lab 49 (RESTCONF JSON y Ansible Idempotente en IOS-XE)

## Configuración en `R1-XE` (`cisco-c8000v`)

```cisco
enable
configure terminal
hostname R1-XE
no ip domain-lookup
!
ip domain-name netops.lab
username netops privilege 15 secret CiscoNetOps26
crypto key generate rsa modulus 2048
ip ssh version 2
!
interface GigabitEthernet1
 description Uplink hacia CTRL1
 ip address 10.70.0.1 255.255.255.0
 no shutdown
 exit
!
ip http secure-server
ip http authentication local
restconf
!
line vty 0 4
 login local
 transport input ssh
 exit
end
copy running-config startup-config
```

Verifica en `R1-XE` que los demonios RESTCONF/YANG hayan arrancado correctamente:

```text
R1-XE# show platform software yang-management process
confd            : Running
nesd             : Running
syncfd           : Running
ncsshd           : Running
dmiauthd         : Running
nginx            : Running
ndbmand          : Running
pubd             : Running
```

## Consulta RESTCONF JSON desde `CTRL1` (`noble-linux`)

Configura la interfaz en `CTRL1` y ejecuta la consulta `GET` sobre el modelo YANG `ietf-interfaces`:

```bash
sudo ip addr add 10.70.0.10/24 dev eth0
sudo ip link set eth0 up
sudo ip route add default via 10.70.0.1

curl -sk -u netops:CiscoNetOps26 \
  -H "Accept: application/yang-data+json" \
  https://10.70.0.1/restconf/data/ietf-interfaces:interfaces | python3 -m json.tool
```

## Playbook Ansible Idempotente (`inventory.ini` + `config_loopback.yml`)

Instala Ansible (y la colección `cisco.ios` o usa `ansible.builtin.uri` con método `PUT` sobre RESTCONF):

```bash
sudo apt-get update && sudo apt-get install -y ansible python3-pip
ansible-galaxy collection install cisco.ios
```

Archivo `inventory.ini`:

```ini
[iosxe]
R1-XE ansible_host=10.70.0.1

[iosxe:vars]
ansible_user=netops
ansible_password=CiscoNetOps26
ansible_connection=ansible.netcommon.network_cli
ansible_network_os=cisco.ios.ios
```

Playbook `config_loopback.yml`:

```yaml
---
- name: Configurar Loopback100 de forma idempotente en R1-XE
  hosts: iosxe
  gather_facts: false
  tasks:
    - name: Asegurar interfaz Loopback100 creada y habilitada
      cisco.ios.ios_interfaces:
        config:
          - name: Loopback100
            description: Creada_via_Ansible
            enabled: true
        state: merged

    - name: Asegurar direccionamiento IPv4 en Loopback100
      cisco.ios.ios_l3_interfaces:
        config:
          - name: Loopback100
            ipv4:
              - address: 10.100.100.1/32
        state: merged
```

Ejecuta el playbook dos veces para confirmar idempotencia:

```bash
ansible-playbook -i inventory.ini config_loopback.yml
ansible-playbook -i inventory.ini config_loopback.yml
```

En la primera ejecución observarás `changed=2` y en la segunda `ok=2 changed=0`.

## Explicación técnica y verificación

1. **Pila RESTCONF en IOS-XE**: `ip http secure-server` levanta el proxy HTTPS (`nginx`) en TCP `443`, `ip http authentication local` delega la validación al usuario local `netops` (privilegio 15) y `restconf` enlaza las peticiones `/restconf/data/` hacia `confd` y los modelos YANG compilados.
2. **Verificación final en `R1-XE`**:
   - `show running-config | include restconf|secure-server` muestra `ip http secure-server` y `restconf`.
   - `show ip interface brief` muestra `GigabitEthernet1` (`10.70.0.1`, `up/up`) y `Loopback100` (`10.100.100.1`, `up/up`).
