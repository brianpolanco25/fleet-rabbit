Botón de acción con cuatro variantes y dos tamaños; el texto siempre es un verbo concreto.

**Provee:** `children` (texto), opcional `icon` (16px), `variant`, `size`, `onClick`. Si solo lleva ícono, pasa `aria-label`.

**Cuándo usar cada variante**
- `primary` — la acción principal de la vista o del panel (Despachar ruta). Una por vista.
- `secondary` — acciones frecuentes junto a la principal (Asignar conductor, Exportar).
- `ghost` — acciones terciarias dentro de tablas, fichas y paneles del mapa (Ver en mapa, Historial).
- `danger` — acciones destructivas o irreversibles (Cancelar ruta, Dar de baja). Pide confirmación antes de ejecutar.

**Tamaños:** `md` (36px) en barras de página y formularios; `sm` (28px) dentro de `FleetTable`, `RoutePanel` y popovers.

**Sí:** "Enganchar remolque", "Asignar conductor". **No:** "OK", "Enviar", "Aceptar" como acción principal.
