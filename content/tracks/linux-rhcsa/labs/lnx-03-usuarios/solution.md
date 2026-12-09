# Solución — Usuarios, grupos y cuentas locales

## Comandos completos (`SRV1`)

```bash
sudo groupadd redes
sudo useradd -m -s /bin/bash -G redes ana
```

*(Si el usuario `ana` ya existiera previamente, se puede añadir al grupo sin perder sus otros grupos suplementarios con)*:
```bash
sudo usermod -aG redes -s /bin/bash ana
```

## Explicación técnica
- `sudo groupadd redes` registra la nueva entrada de grupo en `/etc/group` (y `/etc/gshadow`) asignándole el siguiente GID disponible según `/etc/login.defs`.
- `sudo useradd -m -s /bin/bash -G redes ana` realiza tres acciones clave:
  1. `-m` crea `/home/ana` copiando la plantilla base desde `/etc/skel`.
  2. `-s /bin/bash` fija Bash como intérprete de inicio en `/etc/passwd` (en algunas distribuciones Debian/Ubuntu, omitir `-s` deja `/bin/sh`).
  3. `-G redes` agrega a `ana` al grupo suplementario `redes`, manteniendo su grupo primario privado (`ana`).

## Verificación esperada
```bash
getent group redes
# redes:x:1001:ana

id ana
# uid=1001(ana) gid=1001(ana) groups=1001(ana),1002(redes)
```
