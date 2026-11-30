Selección de una opción de una lista corta, sobre el `<select>` nativo (teclado y móvil funcionan sin trabajo extra).

**Provee:** `label`, `options` (`{value, label}[]`), `value` + `onChange(value)` o `defaultValue`, y opcionales `placeholder`, `hint`, `error`, `required`, `disabled`.

**Uso**
- Hasta ~15 opciones. Para listas largas (conductores de toda la flota, clientes) usa un buscador con `TextField icon="search"` y resultados.
- `placeholder` describe el vacío real: "Sin enganche", "Selecciona un conductor".
- Filtra de antemano lo que no se puede elegir (remolques en taller, licencias vencidas) y explícalo en `hint`.
