### Políticas Basadas en Identidad (Zero Trust Firewall)
En lugar de confiar únicamente en la dirección IP de origen, FortiGate permite exigir autenticación de usuario/grupo antes de autorizar una sesión hacia la WAN.

```fortios
config user local
    edit "ing_redes"
        set type password
        set passwd CiscoLab2025!
    next
end
config user group
    edit "GRP-TI"
        set member "ing_redes"
    next
end
```
