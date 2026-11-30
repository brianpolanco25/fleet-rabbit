Etiqueta del estado operativo de una unidad o ruta: forma + color + texto, nunca solo color.

**Provee:** `status` (`moving` | `idle` | `offline` | `alert` | `maintenance`); opcional `label` para un motivo más específico y `size`.

| status | Forma | Etiqueta por defecto |
| --- | --- | --- |
| `moving` | círculo lleno | En movimiento |
| `idle` | pausa (dos barras) | Detenido |
| `offline` | círculo hueco | Sin señal |
| `alert` | triángulo | Alerta |
| `maintenance` | cuadrado | Mantenimiento |

**Uso**
- `size="sm"` en `FleetTable`; `md` en fichas de vehículo, remolque y conductor.
- Para alertas, usa `label` con la causa: "Exceso de velocidad", "Salida de geocerca", "Pánico".
- Para rutas reutiliza el mismo vocabulario: `moving` + "A tiempo", `idle` + "Retrasada 18 min".
- No inventes estados nuevos con otros colores; si hace falta uno, se agrega primero como token `status-*`.
