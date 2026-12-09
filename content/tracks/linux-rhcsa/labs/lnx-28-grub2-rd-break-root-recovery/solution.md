### Configuración y Análisis de Arranque en `LNX-BOOT`
```bash
sudo systemctl set-default multi-user.target
sudo sed -i 's/^GRUB_TIMEOUT=.*/GRUB_TIMEOUT=3/' /etc/default/grub
sudo update-grub || sudo grub2-mkconfig -o /boot/grub2/grub.cfg
systemd-analyze blame | head -n 10 > /tmp/boot-report.txt
```

### Explicación Técnica y Verificación
- `systemctl set-default multi-user.target` actualiza el enlace simbólico `/etc/systemd/system/default.target` para iniciar en modo consola servidor sin interfaz gráfica.
- Modificar `GRUB_TIMEOUT=3` en `/etc/default/grub` y regenerar `grub.cfg` reduce la espera del menú de arranque a 3 segundos.
- `systemd-analyze blame` ordena las unidades por tiempo de inicialización para detectar cuellos de botella en `/tmp/boot-report.txt`. Verifica con `systemctl get-default` y `grep GRUB_TIMEOUT=3 /etc/default/grub`.
