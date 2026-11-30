Campo de texto con etiqueta, ayuda o error debajo, ícono y sufijo de unidad opcionales.

**Provee:** `label` (siempre visible, nunca solo placeholder), `value` + `onChange(value)` o `defaultValue`, y opcionales `hint`, `error`, `required`, `mono`, `suffix`, `icon`, `type`, `inputMode`, `placeholder`, `disabled`.

**Uso**
- `mono` en placas, IMEI, VIN, kilometraje y coordenadas.
- `suffix` para la unidad (km, ton, L, km/h); el valor va sin unidad.
- `error` reemplaza a `hint` y dice qué corregir: "El IMEI debe tener 15 dígitos." Valida al salir del campo, no mientras se escribe.
- Campos en grillas de 2–3 columnas con `gap` `space-4`; agrupa por bloque (Identificación, Capacidad, Equipo GPS).
