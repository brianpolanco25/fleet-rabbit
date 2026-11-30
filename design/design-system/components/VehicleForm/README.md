Patrón de formulario de alta/edición (vehículo, remolque, conductor): tarjeta con encabezado, bloques titulados y acciones al pie.

**Arma con:** `TextField`, `Select`, `Button`. Ancho máximo 760px, grilla de 3 columnas (2 en tablet, 1 en móvil) con `gap` `space-4`.

**Bloques por entidad**
- Vehículo: Identificación (placa, tipo, nº económico, marca, modelo, año) · Capacidad y uso · Equipo GPS (IMEI, protocolo, intervalo) · Documentos (seguro, marbete, revista).
- Remolque: Identificación (placa, tipo: furgón, plataforma, refrigerado, cama baja) · Capacidad (ton, m³, ejes) · Documentos.
- Conductor: Datos personales · Licencia (categoría, vencimiento) · Contacto · Asignación actual.

**Uso**
- Título del bloque en `caption` `ink-muted`; acción principal a la derecha del pie con verbo + objeto ("Guardar vehículo").
- Al guardar con errores, enfoca el primer campo con error.
- Documentos con vencimiento a menos de 30 días: `StatusBadge status="idle" label="Vence en 12 días"`; vencido: `status="alert"`.
