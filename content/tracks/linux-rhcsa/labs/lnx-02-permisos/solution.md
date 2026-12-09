# Solución — Permisos de archivos y umask

## Comandos completos (`SRV1`)

```bash
sudo touch /opt/perm_test.sh /opt/secreto.key
sudo chmod 750 /opt/perm_test.sh
sudo chmod 600 /opt/secreto.key
```

*(Opcional para asignar propietario explícito y probar `umask`)*:
```bash
sudo chown root:root /opt/perm_test.sh /opt/secreto.key
umask
```

## Explicación técnica
- En Linux, la máscara de bits octales asigna `4` a lectura (`r`), `2` a escritura (`w`) y `1` a ejecución (`x`).
- `chmod 750 /opt/perm_test.sh` establece `rwxr-x---`: el propietario (`root`) puede leer, editar y ejecutar el script; los miembros del grupo asignado pueden leerlo y ejecutarlo (`5 = 4 + 1`); y cualquier otro usuario (`others`) recibe `0` (acceso denegado).
- `chmod 600 /opt/secreto.key` establece `rw-------`, estándar exigido por utilidades criptográficas y demonios como OpenSSH para evitar la exposición de material secreto frente a usuarios locales sin privilegios.
- `stat -c '%a'` imprime directamente los dígitos octales almacenados en el inodo, lo que permite automatizar auditorías de cumplimiento sin depender del formato humano de `ls -l`.

## Verificación esperada
```bash
stat -c '%a' /opt/perm_test.sh
# 750

stat -c '%a' /opt/secreto.key
# 600

ls -l /opt/perm_test.sh /opt/secreto.key
# -rwxr-x--- 1 root root 0 ... /opt/perm_test.sh
# -rw------- 1 root root 0 ... /opt/secreto.key
```
