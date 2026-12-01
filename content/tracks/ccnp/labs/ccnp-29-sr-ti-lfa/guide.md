### Escenario CCNP: Segment Routing Fast Reroute (TI-LFA) y SRGB
Implementa los mecanismos avanzados requeridos para **TI-LFA, SRGB, Loop-Free Alternate** en GNS3 y comprueba la convergencia del plano de control y datos.

```cisco
conf t
router isis CORE
 fast-reroute per-prefix level-2 all
 fast-reroute ti-lfa level-2
end
```
