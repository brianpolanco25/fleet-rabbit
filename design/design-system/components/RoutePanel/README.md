Panel flotante (340px) con el resumen de una ruta: código, origen → destino, unidad, remolque, conductor, ETA final, progreso y línea de tiempo de paradas.

**Provee:** `route` (`code`, `origin`, `destination`, `vehicle`, `trailer?`, `driver`, `etaFinal`, `delayMin?`, `stops[]` con `name`, `eta`, `status` `done|current|pending|late`, `note?`) y opcional `actions` (botones `size="sm"`).

**Uso**
- Se abre al seleccionar una ruta o una unidad con ruta activa; flota sobre el mapa con `shadow-float` y `radius-lg`.
- `delayMin > 0` cambia el badge a "Retrasada N min" (`status-idle`); el cálculo de ETA lo hace el backend.
- Paradas: completada (punto `status-moving`, tramo en `accent`), en curso (punto `brand` con halo), pendiente (punto hueco), retrasada (cuadro `status-idle`, ETA en `status-idle`).
- La barra de progreso usa `accent`, igual que la ruta recorrida en el mapa.
- Máximo dos acciones en el pie: una `primary` (Ver en mapa) y una `ghost` (Llamar conductor).
