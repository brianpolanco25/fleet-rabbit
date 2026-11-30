Ícono de trazo (24×24, trazo 1.5px, extremos redondeados) que hereda `currentColor`.

**Provee:** `name` (uno de `Flota.ICON_NAMES`), opcional `size` (16 en campos y botones `sm`, 20 en navegación y botones `md`, 24 en encabezados), `label` si el ícono comunica algo sin texto al lado (si no, queda `aria-hidden`).

**Set:** truck, trailer, driver, route, map-pin, map, geofence, alert, fuel, wrench, clock, document, search, filter, plus, close, chevron-right, chevron-down, phone, signal-off, layers, dashboard, settings, link. Los mismos dibujos están como SVG sueltos en el grupo de assets *Icons*.

**Uso**
- Color por contexto: `ink` por defecto, `ink-muted` en campos y metadatos, `brand` en el ítem de navegación activo, `status-*` solo dentro de badges y alertas.
- Un ícono solo nunca reemplaza un estado: va con `StatusBadge` o texto.
- Para íconos nuevos, dibújalos en la misma retícula 24px con trazo 1.5 y agrégalos aquí antes de usarlos.
