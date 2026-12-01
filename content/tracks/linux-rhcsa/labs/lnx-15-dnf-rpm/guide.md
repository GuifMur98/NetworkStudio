### Gestión de software: repositorios, dnf/apt y rpm/dpkg
Configura repositorios de paquetes, consulta dependencias y verifica integridad de paquetes.

#### Comandos clave
```bash
sudo apt-get update -y >/dev/null 2>&1 || true
sudo apt-get install -y tcpdump curl >/dev/null 2>&1 || sudo dnf install -y tcpdump curl >/dev/null 2>&1 || true
```
