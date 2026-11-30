# Flota — cómo usarlo en la app

## Contenido

| Ruta | Qué es |
| --- | --- |
| `README.md` | Guía de marca: principios, voz, color, estados, mapa, íconos |
| `tokens.json` | Tokens fuente (colores claro/oscuro, tipografía, espaciado, radios, sombra) |
| `tokens.css` | Los mismos tokens como variables CSS (`--brand`, `--space-4`…) y clases de texto (`.body`, `.data`…) |
| `components/bundle.js` | Componentes React 18 en `window.Flota` (script clásico) |
| `components/bundle.css` | Estilos de los componentes (clases `fl-*`, solo usan tokens) |
| `components/index.d.ts` | Props de cada componente |
| `components/<Comp>/README.md` | Guía de uso de cada componente |
| `components/<Comp>/preview.html` | Ejemplo de uso de cada componente |
| `assets/Icons/*.svg` | 24 íconos SVG (trazo `#14191a`) |
| `ejemplo.html` | Página de prueba: navegación + tabla de flota + cambio de tema |

## Rápido (HTML / prototipo)

Abre `ejemplo.html` en un servidor local (`npx serve .`). Carga `tokens.css`, `components/bundle.css`, React 18 y `components/bundle.js`; luego usa `window.Flota.FleetTable`, etc.

## En un proyecto React / Next.js / Vite

1. Copia `tokens.css` y `components/bundle.css` a tus estilos globales.
2. Pon el tema en `<html data-theme="light">` o `"dark"`.
3. Usa los componentes de dos formas:
   - Rápida: carga `bundle.js` después de React (expone `window.Flota`).
   - Recomendada: porta cada componente a un `.tsx` propio usando `index.d.ts` como contrato y las mismas clases `fl-*`; así quedan tipados y con tree-shaking.
4. Íconos: usa `<Icon name="truck" />` o importa los SVG cambiando `stroke="#14191a"` por `stroke="currentColor"`.

## Con Tailwind

Mapea los tokens en `tailwind.config`: `colors: { brand: 'var(--brand)', ink: 'var(--ink)', ... }`, `spacing` y `borderRadius` igual. No dupliques valores: la fuente es `tokens.css`.
