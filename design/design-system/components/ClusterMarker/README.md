Círculo `brand` con el número de unidades agrupadas; al tocarlo, el mapa acerca hasta separarlas.

**Provee:** `count`, `onClick` (haz zoom a los límites del grupo), opcional `hasAlert`.

**Uso**
- Tamaño automático: 32px (< 10), 40px (< 100), 48px (100+).
- `hasAlert` cuando cualquier unidad del grupo está en `status-alert`: añade un punto rojo con "!". Una alerta nunca debe quedar escondida dentro de un clúster sin esta marca.
- Agrupa con la librería del mapa (supercluster, `cluster: true` de MapLibre) a partir de ~40 unidades visibles y deja de agrupar desde zoom 14.
