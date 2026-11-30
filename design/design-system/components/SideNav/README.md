Barra lateral de navegación entre módulos, con contadores y versión colapsada de 56px para dejar más espacio al mapa.

**Provee:** `items` (`{id, label, icon, href?, count?, countTone?}`), `activeId`, `onSelect(id)` o `href` por ítem, opcionales `collapsed`, `productName`, `footer` (configuración, usuario).

**Uso**
- Orden fijo: Mapa en vivo, Vehículos, Remolques, Conductores, Rutas, Geocercas, Alertas, Mantenimiento.
- `count` neutro para totales; `countTone="alert"` solo en Alertas, con el número de alertas abiertas.
- En la vista de mapa arranca colapsada; en módulos de gestión, expandida. Guarda la preferencia por usuario.
- El cuadro verde junto al nombre es provisional hasta tener logo.
