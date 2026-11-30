Marcador de una unidad sobre el mapa: círculo de 28px en el color de estado, glifo blanco (o oscuro en tema oscuro) y etiqueta de placa.

**Provee:** `status`, `plate`, `heading` (grados, 0 = norte; solo se dibuja en `moving`), `selected`, `onClick`. Renderízalo dentro del overlay HTML de tu librería de mapas (MapLibre `Marker`, Leaflet `divIcon`, Google `AdvancedMarkerElement`) anclado al centro del círculo.

**Glifos:** flecha de rumbo (en movimiento), pausa (detenido), guion (sin señal), exclamación (alerta), cuadrado (mantenimiento).

**Uso**
- La unidad seleccionada o seguida lleva `selected`: halo y etiqueta en `accent`, igual que su ruta activa.
- Con más de ~40 unidades visibles, agrupa en clústeres (círculo `brand` con conteo en `brand-ink`) y oculta etiquetas con `showLabel={false}` por debajo del zoom 12.
- Es un `<button>`: navegable con teclado y con nombre accesible "placa · estado".
- No rotes el marcador completo, solo la flecha (`heading`); la placa siempre se lee horizontal.
