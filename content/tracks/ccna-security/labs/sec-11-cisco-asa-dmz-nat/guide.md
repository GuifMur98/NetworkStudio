### Arquitectura Cisco ASAv
El flujo fluye automáticamente de **mayor security-level a menor** (100 -> 50 -> 0), mientras que cualquier tráfico de menor a mayor nivel requiere explícitamente un `access-list` entrante.
