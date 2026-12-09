# Solución — Gestión de software: repositorios, dnf/apt y rpm/dpkg

## Comandos completos (`SRV1`)

```bash
if command -v apt-get >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y tcpdump curl iproute2
  apt-cache policy tcpdump curl iproute2
  dpkg -l tcpdump curl iproute2
else
  sudo dnf install -y tcpdump curl iproute
  dnf info tcpdump curl iproute
  rpm -qi tcpdump curl iproute
fi
```

## Explicación técnica
- En `noble-linux` (Ubuntu 24.04), `apt-get update` sincroniza las listas locales (`/var/lib/apt/lists/`) con los repositorios definidos en `/etc/apt/sources.list.d/` antes de instalar o actualizar `tcpdump`, `curl` e `iproute2` (paquete que provee la suite `ip` / `ss`).
- `apt-cache policy` muestra la versión instalada, la candidata y la URL/componente del repositorio de origen (por ejemplo `noble/main`), mientras que `dpkg -l` confirma que el estado de instalación es `ii` (*installed*).
- La rama alternativa (`dnf`/`rpm`) permite replicar exactamente la misma auditoría de repositorios y metadatos en sistemas basados en RHEL 9 / RHCSA (`iproute` en lugar de `iproute2`).

## Verificación esperada
```bash
which tcpdump curl ip
# /usr/bin/tcpdump
# /usr/bin/curl
# /usr/sbin/ip
```
