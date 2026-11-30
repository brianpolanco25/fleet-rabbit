# Flota

Vehículos, remolques, conductores y rutas, en vivo sobre el mapa.

Flota es el sistema de diseño de la app web de gestión logística: una herramienta de operación para despachadores y supervisores que pasan el turno entero mirándola. Todo aquí prioriza leer rápido el estado de la flota, distinguir excepciones de un vistazo y actuar con pocos clics. *Flota* es un nombre de trabajo; cámbialo en el índice cuando la app tenga nombre definitivo.

## Módulos de la app

| Módulo | Qué muestra | Dato protagonista |
| --- | --- | --- |
| Mapa en vivo | Posición de cada unidad, ruta activa, geocercas | Estado + última posición |
| Vehículos | Cabezotes, camiones y livianos: ficha, documentos, mantenimiento | Placa |
| Remolques | Trailers, furgones, plataformas; enganche actual | Placa / nº económico |
| Conductores | Licencia, asignación actual, horas de manejo | Nombre + licencia |
| Rutas | Planificación, paradas, ETA, cumplimiento | ETA y desviación |

## Principios

1. **Excepciones primero.** La vista normal es calma (neutros + `brand`); el color de estado aparece solo donde algo requiere atención.
2. **El mapa manda.** La UI vive en paneles alrededor o encima del mapa; nunca lo tapa más de lo necesario.
3. **Datos alineados.** Placas, coordenadas, velocidades y ETAs van en el estilo `data` (monoespaciado) para que se comparen en columna.
4. **Densidad con aire.** Filas de 40px, padding `space-3`; nada de tarjetas gigantes con un solo número.

## Voz y contenido

- Español neutro dominicano, tuteo en la interfaz ("Asigna un conductor"), sentencia en mayúscula inicial, sin mayúsculas sostenidas.
- Verbos concretos en botones: **Asignar**, **Despachar**, **Enganchar remolque**, **Ver en mapa**. Nunca "OK" ni "Enviar".
- Unidades: km, km/h, litros, °C. Hora en 24 h (`14:05`), zona America/Santo_Domingo. Fechas `30 nov 2026`.
- Tiempo relativo para reportes recientes ("hace 2 min"), absoluto en el tooltip.
- Placas tal cual el registro (`L-482915`), sin reformatear.
- Errores: qué pasó + qué hacer. "La unidad L-482915 no reporta desde las 13:40. Revisa el equipo GPS o llama al conductor."

## Fundamentos visuales

**Color.** Neutros (`surface-000/100/200`, `border`, `ink`, `ink-muted`) cubren ~90% de la pantalla. `brand` (verde petróleo) marca acción primaria y selección. `accent` (ámbar carretera) se reserva para la ruta activa y la unidad seguida en el mapa; nunca como texto. Dos temas: Claro (oficina) y Oscuro (sala de control nocturna); ambos cumplen 4.5:1 en texto.

**Estados de unidad** — el vocabulario central de la app:

| Token | Vehículo | Ruta |
| --- | --- | --- |
| `status-moving` | En movimiento | En curso, a tiempo |
| `status-idle` | Detenido, motor encendido | Retrasada |
| `status-offline` | Sin señal / reporte vencido | — |
| `status-alert` | Pánico, exceso de velocidad, geocerca | Desvío |
| `status-maintenance` | En taller / fuera de servicio | — |

Regla: un estado **siempre** lleva etiqueta o ícono además del color (marcador con forma distinta, badge con texto). Verde y rojo difieren en matiz más que en luminosidad, así que el color solo no basta.

**Tipografía.** IBM Plex Sans para la interfaz, IBM Plex Mono (`data`) para cifras e identificadores. Ambas se cargan de Google Fonts. Un `display` por vista como máximo.

**Espacio y forma.** Escala de 4px (`space-1` … `space-6`). Esquinas discretas: `radius-sm` en badges e inputs, `radius-md` en botones y tarjetas, `radius-lg` en paneles flotantes. Bordes de 1px en lugar de sombras; `shadow-float` solo para lo que flota sobre el mapa.

**Foco.** Anillo `focus` de 2px con 2px de offset en todo control interactivo, incluidos los marcadores del mapa.

## Mapa

- Orden de capas: mapa base · geocercas · ruta planificada · ruta recorrida · paradas · clústeres · marcadores · unidad seleccionada · paneles (ver el patrón *MapLayers*).
- Geocerca: relleno `geofence-fill`, contorno `geofence` 2px punteado (6/4), etiqueta con el nombre.
- Ruta planificada: `route-planned` 2px punteada. Ruta recorrida/activa: `accent` 4px sólida.
- Marcador de unidad (`VehicleMarker`): círculo de 28px con glifo `on-status`, relleno `status-*` y borde `surface-000` de 2px para separarlo de cualquier fondo.
- Unidad seleccionada: halo `accent` + `RoutePanel` arriba a la derecha.
- Clústeres (`ClusterMarker`): círculo `brand` con conteo en `brand-ink`; si contienen una alerta, punto `status-alert`.
- Mapa base vectorial desaturado (claro y oscuro) para que estados y `accent` sean lo más saturado de la pantalla.

## Componentes

| Grupo | Componentes |
| --- | --- |
| Base | `Icon` |
| Acciones | `Button` |
| Estado | `StatusBadge` |
| Mapa | `VehicleMarker`, `ClusterMarker` |
| Datos | `FleetTable` |
| Rutas | `RoutePanel` |
| Formularios | `TextField`, `Select` |
| Navegación | `SideNav` |
| Patrones | `VehicleForm` (alta de vehículo, remolque, conductor), `MapLayers` (vista de mapa) |

Todos se exponen en `window.Flota` (React 18) y se estilan solo con tokens; al portar a otro stack conserva las clases `fl-*` de `components/bundle.css` o sus valores.

## Iconografía

Set propio de 24 íconos de trazo (retícula 24px, trazo 1.5px, extremos redondeados), disponible como componente `Icon` (hereda `currentColor`) y como SVG sueltos en el grupo *Icons*. Tamaños: 16px en campos y botones `sm`, 20px en navegación y botones `md`, 24px en encabezados. Color `ink` por defecto, `ink-muted` en campos y metadatos, `brand` en el ítem de navegación activo; color de estado solo dentro de badges y alertas. Sin emoji en la interfaz.

Sin logo todavía: el nombre se escribe en IBM Plex Sans 600 junto a un cuadro `brand` de 24px como marca provisional.
