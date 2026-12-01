### Arquitectura AAA en Cisco IOS
Usa `aaa new-model`, define el bloque `tacacs server ISE-TACACS` y encadena siempre `local` al final del método para evitar bloquearte fuera del equipo si el servidor AAA cae.
