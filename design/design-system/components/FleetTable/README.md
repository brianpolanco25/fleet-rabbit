Listado denso de unidades con placa, tipo, remolque enganchado, conductor, estado, velocidad y último reporte.

**Provee:** `rows` (`FleetRow[]`: `id`, `plate`, `type`, `trailer?`, `driver?`, `status`, `speed?`, `lastReport` ya formateado), opcional `selectedId` y `onSelect`. El contenedor define el alto; la cabecera queda fija al hacer scroll.

**Uso**
- Junto al mapa: seleccionar una fila centra y selecciona su `VehicleMarker`, y viceversa.
- Placas, remolques y velocidad van en `data` (mono, alineado); velocidad a la derecha.
- Vacíos explícitos: "Sin enganche", "Sin asignar", "—" para velocidad desconocida.
- `lastReport` relativo ("hace 2 min"); en `offline` se pinta en `status-offline`.
- Ordena por defecto con las excepciones arriba: alerta, sin señal, detenido, en movimiento, mantenimiento.
- Filtros, búsqueda y paginación los pone la vista, no la tabla.
