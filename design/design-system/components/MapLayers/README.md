Patrón de la vista de mapa: orden de capas, estilos de geocerca y rutas, leyenda y controles.

**Orden de capas (de abajo arriba):** mapa base (tiles) · geocercas · ruta planificada · ruta recorrida · paradas · clústeres · marcadores · unidad seleccionada · paneles flotantes.

**Estilos**
- Geocerca: relleno `geofence-fill`, contorno `geofence` 2px con guion 6/4, etiqueta con nombre en `surface-000` y borde `geofence`.
- Ruta planificada: `route-planned` 2px, guion 6/4. Ruta recorrida: `accent` 4px, sólida, uniones redondeadas.
- Paradas: círculo de 12px, relleno `surface-000`, borde `ink` 2px.
- Salida de geocerca: el marcador pasa a `alert` y se crea una alerta; la geocerca no cambia de color.

**Mapa base:** usa un estilo vectorial claro y desaturado (y su versión oscura con el tema Oscuro) para que los colores de estado y `accent` sean lo más saturado de la pantalla. Controles (zoom, capas) con `Button variant="secondary" size="sm"` abajo a la izquierda; leyenda abajo a la derecha; `RoutePanel` arriba a la derecha.
