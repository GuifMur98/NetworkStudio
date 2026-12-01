```cisco
conf t
flow record REC-V4
 match ipv4 source address
 match ipv4 destination address
 match transport destination-port
 collect counter bytes
 collect counter packets
flow exporter EXP-COLLECTOR
 destination 10.1.12.2
 transport udp 9995
flow monitor FLOW-MON-1
 record REC-V4
 exporter EXP-COLLECTOR
interface Gi0/0
 ip flow monitor FLOW-MON-1 input
end
```
