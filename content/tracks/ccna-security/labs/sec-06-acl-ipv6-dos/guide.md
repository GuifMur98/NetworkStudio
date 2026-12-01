### Seguridad en IPv6 (No rompe Neighbor Discovery)
¡Cuidado! En IPv6 **ARP ya no existe**; si bloqueas todo ICMPv6 rompes la resolución MAC. Debes permitir `nd-ns` y `nd-na` antes de denegar tráfico no deseado.
