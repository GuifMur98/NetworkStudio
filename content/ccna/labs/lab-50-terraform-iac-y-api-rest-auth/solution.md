# Solución — Terraform IaC, Autenticación API REST (CRUD) y Verificación OS Cliente

## Configuración en R1 (`vios-l3`)

Configura las interfaces, credenciales locales privilegiadas y el servidor web HTTP/HTTPS autenticado para permitir consultas remotas desde el controlador Linux:

```cisco
enable
configure terminal
hostname R1
ip domain-name lab.local
username netops privilege 15 algorithm-type scrypt secret CiscoNetOps26!
!
interface GigabitEthernet0/0
 ip address 10.75.0.1 255.255.255.0
 no shutdown
!
interface Loopback0
 ip address 10.75.255.1 255.255.255.255
!
ip http server
ip http secure-server
ip http authentication local
end
write memory
```

## Configuración y Verificación en DEV-CTL (`noble-linux`)

Primero se valida la configuración de red del sistema operativo cliente (`1.10`) asegurando ruta por defecto y resolución local hacia `r1.lab.local`:

```bash
sudo ip addr replace 10.75.0.10/24 dev eth0
sudo ip link set eth0 up
sudo ip route replace default via 10.75.0.1 dev eth0
grep -q "r1.lab.local" /etc/hosts || echo "10.75.0.1 r1.lab.local" | sudo tee -a /etc/hosts

# Verificación de cliente OS
ip -4 addr show eth0
ip route
ping -c 3 10.75.0.1

# Prueba REST API (GET con autenticación Basic sobre HTTPS)
curl -sk -u netops:CiscoNetOps26! \
  -H "Accept: application/json" \
  https://10.75.0.1/level/15/exec/-/show/ip/interface/brief/CR
```

Luego creamos el manifiesto declarativo de infraestructura como código en `/root/iac-lab/main.tf` siguiendo la estructura estándar HCL de Terraform:

```bash
sudo mkdir -p /root/iac-lab
cat << 'EOF' | sudo tee /root/iac-lab/main.tf
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    iosxe = {
      source  = "CiscoDevNet/iosxe"
      version = "~> 0.6.0"
    }
  }
}

provider "iosxe" {
  url      = "https://10.75.0.1"
  username = "netops"
  password = var.router_password
  insecure = true
}

variable "router_password" {
  type      = string
  sensitive = true
}

resource "iosxe_interface_loopback" "mgmt_lo10" {
  name        = 10
  description = "Loopback aprovisionada por Terraform IaC"
  ipv4_address      = "10.75.10.1"
  ipv4_address_mask = "255.255.255.255"
}
EOF
```

## Explicación Técnica y Verificación Final

- **Por qué cumple:** En `R1`, `ip http authentication local` obliga a presentar credenciales válidas del usuario `netops` para cualquier llamada HTTP/REST, evitando accesos no autenticados. En `DEV-CTL`, la tabla de enrutamiento dirige el tráfico fuera de subred por `10.75.0.1`, y `main.tf` modela el estado deseado declarativo de forma idempotente (en producción se valida con `terraform init` y `terraform plan` antes de ejecutar `terraform apply`).
- **Comandos de confirmación:** `show ip interface brief` y `show running-config | include ip http` en `R1`; `ip route` y `cat /root/iac-lab/main.tf` en `DEV-CTL`.
