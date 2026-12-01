```cisco
conf t
policy-map CHILD-LLQ
 class class-default
  fair-queue
policy-map PARENT-SHAPE
 class class-default
  shape average 10000000
  service-policy CHILD-LLQ
end
```
