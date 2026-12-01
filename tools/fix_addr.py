import re

with open("tools/labs_spec_m4_m5_m6.py", "r", encoding="utf-8") as f:
    text = f.read()

# For lab-21
text = text.replace(
    """## Topología

```text
[ PC1 (Dispositivo Legítimo) ] --- Gi0/1 (Port Security Sticky) [ SW1 (Catalyst L2) ]
```

## Tareas""",
    """## Topología

```text
[ PC1 (Dispositivo Legítimo) ] --- Gi0/1 (Port Security Sticky) [ SW1 (Catalyst L2) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| SW1 | SVI VLAN 1 | 192.168.1.2/24 |
| PC1 | Eth0 | 192.168.1.10/24 |

## Tareas"""
)

# For lab-22
text = text.replace(
    """## Topología

```text
[ PC1 (Cliente SSH) ] ======= Gi0/0 (192.168.1.0/24) ======= [ R1 (Servidor SSHv2) ]
```

## Tareas""",
    """## Topología

```text
[ PC1 (Cliente SSH) ] ======= Gi0/0 (192.168.1.0/24) ======= [ R1 (Servidor SSHv2) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| R1 | Gi0/0 | 192.168.1.1/24 |
| PC1 | Eth0 | 192.168.1.10/24 |

## Tareas"""
)

# For lab-23
text = text.replace(
    """## Topología

```text
               [ R1-DHCP (Servidor Confiable) ]
                             | Gi0/0 (Puerto TRUSTED)
               [        SW1 (Switch L2)        ]
                  /                         \\
     Gi0/1 (UNTRUSTED)                   Gi0/2 (UNTRUSTED)
                /                             \\
        [ PC1 (Cliente) ]             [ PC2 (Cliente) ]
```

## Tareas""",
    """## Topología

```text
               [ R1-DHCP (Servidor Confiable) ]
                             | Gi0/0 (Puerto TRUSTED)
               [        SW1 (Switch L2)        ]
                  /                         \\
     Gi0/1 (UNTRUSTED)                   Gi0/2 (UNTRUSTED)
                /                             \\
        [ PC1 (Cliente) ]             [ PC2 (Cliente) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| R1-DHCP | Gi0/0 | 192.168.10.1/24 |
| PC1 | Eth0 | DHCP |
| PC2 | Eth0 | DHCP |

## Tareas"""
)

# For lab-25
text = text.replace(
    """## Topología

```text
                     [ CORE-R1 (Núcleo OSPF) ]
                                |
                   [ DIST-SW1 ] === [ DIST-SW2 ]
                   (Root V10)         (Root V20)
                         \\           /
                          [ ACCESS-SW3 ]
```

## Tareas""",
    """## Topología

```text
                     [ CORE-R1 (Núcleo OSPF) ]
                                |
                   [ DIST-SW1 ] === [ DIST-SW2 ]
                   (Root V10)         (Root V20)
                         \\           /
                          [ ACCESS-SW3 ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP / SVI |
|---|---|---|
| CORE-R1 | Gi0/0 | 10.0.0.1/30 |
| DIST-SW1 | SVI VLAN 99 | 192.168.99.1/24 |
| DIST-SW2 | SVI VLAN 99 | 192.168.99.2/24 |
| ACCESS-SW3 | SVI VLAN 99 | 192.168.99.3/24 |

## Tareas"""
)

# For lab-26
text = text.replace(
    """## Topología

```text
[ INTERNAL-R2 (4 Loopbacks: 172.16.0.0/22) ] === [ HQ-EDGE ] === Gi0/0 (WAN) === [ ISP ]
                                                     |
                                            [ WEB-SERVER (NAT Estático) ]
```

## Tareas""",
    """## Topología

```text
[ INTERNAL-R2 (4 Loopbacks: 172.16.0.0/22) ] === [ HQ-EDGE ] === Gi0/0 (WAN) === [ ISP ]
                                                     |
                                            [ WEB-SERVER (NAT Estático) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IP |
|---|---|---|
| HQ-EDGE | Gi0/0 | 203.0.113.2/30 |
| HQ-EDGE | Gi0/1 | 10.0.12.1/30 |
| HQ-EDGE | Gi0/2 | 192.168.100.1/24 |
| ISP | Gi0/0 | 203.0.113.1/30 |
| WEB-SERVER | Eth0 | 192.168.100.50/24 |

## Tareas"""
)

with open("tools/labs_spec_m4_m5_m6.py", "w", encoding="utf-8") as f:
    f.write(text)

print("Updated labs_spec_m4_m5_m6.py")
