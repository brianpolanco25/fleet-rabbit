# Flota — app web de gestión logística

Contexto para Claude Code. El diseño se hizo en un canvas de Claude (prototipo navegable); este paquete trae ese prototipo, el sistema de diseño y las reglas de producto que salieron de las revisiones.

Diseño de referencia: https://claude.ai/artifact/4ggvxco7C8dHSFJytufg3s

## Contenido del paquete

| Ruta | Qué es |
| --- | --- |
| `design-system/` | Sistema de diseño Flota: `tokens.css`, `tokens.json`, `components/bundle.js` + `bundle.css` (React 18, `window.Flota`), `components/index.d.ts` (props), íconos SVG. **El ícono `geofence` ya es el nuevo (polígono con vértices).** |
| `prototipo/*.dc.html` | Pantallas del prototipo. Son referencia visual y de comportamiento, **no código para copiar**: usan un runtime propio del canvas (`<x-dc>`, `<sc-for>`, `<x-import>`, `renderVals()`). Los datos de ejemplo y la lógica de estados están en el `<script type="text/x-dc">` de cada archivo. |
| `prototipo/canvas.json` | Índice del canvas (lista de pantallas). |

## Reglas del sistema de diseño (no negociables)

- Solo tokens de `tokens.css`; nada de colores sueltos. Temas `light` y `dark` vía `data-theme`.
- Componentes: portar cada uno de `bundle.js` a `.tsx` usando `index.d.ts` como contrato y las clases `fl-*` de `bundle.css`.
- Un estado nunca se comunica solo con color: siempre forma o ícono + texto.
- `accent` (ámbar) solo para la ruta recorrida y la unidad seguida; nunca como texto.
- Placas, coordenadas, velocidades y horas en `IBM Plex Mono` (`.data`).
- Español dominicano, tuteo, verbos concretos en botones, hora 24 h, zona `America/Santo_Domingo`.
- Íconos de trazo del set; sin emoji.

## Pantallas

| Archivo | Pantalla | Puntos clave |
| --- | --- | --- |
| `Main.dc.html` | Mapa en vivo | Mapa limpio por defecto; barra de íconos (Capas, Tipo de mapa, Ajustes, Leyenda, Medir, Dibujar geocerca); un panel abierto a la vez; botón "Solo mapa" que oculta todo menos el zoom; lista de unidades ocultable; tarjeta de unidad compacta y minimizable. |
| `RutaDetalle.dc.html` | Detalle de ruta en mapa | Plan vigente vs plan original vs recorrido vs desvíos; reproducción del recorrido; pestañas Pedidos · Resumen · Bitácora · Cambios; panel y reproducción ocultables. |
| `Rutas.dc.html` | Rutas | En curso / Programadas / Completadas, carga entregada %, enlaza al detalle. |
| `Vehiculos.dc.html`, `Remolques.dc.html`, `Conductores.dc.html` | Maestros | Tablas paginadas, fichas, documentos con vencimiento. |
| `NuevoVehiculo.dc.html` | Alta de vehículo | Patrón `VehicleForm`. |
| `IA.dc.html` | Inteligencia | Optimizar rutas (objetivo + restricciones + comparación vs manual), Rendimiento, Anomalías con "Es normal" como feedback. |
| `Reportes.dc.html` | Reportes | Catálogo, vista con filtros/KPIs/gráfica/tabla, programados, exportaciones. |
| `EstadosPedido.dc.html`, `EstadoPedido.dc.html` | Ciclo y componente de estado de pedido | Ver abajo. |

## Escala (diseñar siempre para esto)

- Miles de vehículos y miles de geocercas por cliente, en estados distintos a la vez.
- Listas virtualizadas o paginadas; nunca renderizar todo.
- Mapa: geocercas solo las que están en vista, filtrables por tipo.
- **Agrupación de vehículos (clúster) desactivada por defecto**; se activa en Ajustes del mapa con radio configurable.
- Sin clúster: solo marcadores reales de las unidades (se descartaron los "puntos" genéricos).

## Mapa

- Tipos de mapa: Mapa, Satélite, Relieve, Noche.
- Capas: rastro 30 min, geocercas (+ nombres + tipos), ruta seleccionada, paradas y pedidos, plan original, todas las rutas en curso, tráfico, cierres viales, clima.
- Ajustes: agrupar (on/off + radio), etiqueta (placa/conductor/ninguna), rumbo, seguir unidad, mostrar tarjeta, mostrar barra de estado.
- Orden de capas: base · geocercas · plan · recorrido · paradas · clústeres · marcadores · seleccionada · paneles.
- Tráfico usa verde/ámbar/rojo propios; **pendiente**: definirlos como tokens para no confundirlos con estados de unidad.

## Estados de pedido (máquina de estados)

```
programado → en_ejecucion → en_ruta → en_geocerca → salio_por_confirmar → entregado | entrega_parcial | no_entregado
```

- `en_ejecucion`: al salir la ruta del origen (GPS, salida de geocerca origen), aplica a todos sus pedidos.
- `en_ruta`: solo **un** pedido a la vez, el de la próxima parada (si ninguno está en geocerca).
- `en_geocerca`: entrada a la geocerca del cliente (GPS).
- `salio_por_confirmar`: salida de geocerca sin prueba de entrega. Alerta a despacho tras 15 min (configurable).
- Confirmación dentro de la geocerca salta directo a `entregado` / `entrega_parcial` / `no_entregado`.
- Al confirmar se guarda: líneas (plan, entregado, rechazado + motivo), firma, fotos, hora y coordenadas.
- Lógica de referencia: función `stateOf` en `RutaDetalle.dc.html`.

## Entidades mínimas

Vehículo, Remolque, Conductor, Equipo GPS, Geocerca (polígono, tipo), Ruta (versiones v1..vN con diff), Parada, Pedido, LíneaDePedido, PruebaDeEntrega, Evento (bitácora: GPS, app conductor, despacho, sistema), Alerta, Anomalía (con feedback), Reporte programado.

## IA

- Optimización de rutas con objetivo (costo / tiempo / equilibrio) y restricciones (ventanas, capacidad kg/m³/pallets, tipo de unidad, zonas restringidas, horas de manejo, prioridades, regreso al CD). Siempre requiere revisión humana antes de despachar.
- Aprende del histórico: tiempos de servicio por cliente, tráfico por franja, ventanas reales.
- Detección de anomalías: combustible, pérdida de GPS repetida, paradas no programadas, desvíos recurrentes, puerta/temperatura, descargas atípicas. "Es normal" alimenta el modelo.

## Notas

- Todas las cifras, placas, nombres y correos del prototipo son de ejemplo.
- El mapa del prototipo es un dibujo; en producción va un mapa vectorial real.
