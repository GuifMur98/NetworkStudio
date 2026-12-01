### Route-Based IPsec VPN en FortiOS
A diferencia de ASA/IOS clásico con crypto maps, FortiGate crea una interfaz virtual `tunnel` asociada a `phase1-interface`, sobre la cual enrutas tráfico con `config router static` y lo autorizas con `config firewall policy`.

> **Nota de licencia de evaluación FortiOS KVM:** En imágenes sin licencia paga, configura propuestas compatibles (`set proposal des-sha1` / `des-md5`).
