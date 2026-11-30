/* @ds-bundle: {"format":4,"namespace":"Flota","components":[{"name":"Button"},{"name":"StatusBadge"},{"name":"VehicleMarker"},{"name":"FleetTable"},{"name":"RoutePanel"},{"name":"ClusterMarker"},{"name":"SideNav"},{"name":"TextField"},{"name":"Select"},{"name":"Icon"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;

  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]);
    return out.join(' ');
  }

  var STATUS_LABELS = {
    moving: 'En movimiento',
    idle: 'Detenido',
    offline: 'Sin señal',
    alert: 'Alerta',
    maintenance: 'Mantenimiento'
  };

  /* Glyph per status: shape differs so status never depends on color alone. */
  function StatusGlyph(props) {
    var s = props.status, size = props.size || 10;
    var c = 'fl-glyph fl-glyph--' + s;
    var v = '0 0 10 10';
    if (s === 'moving') return h('svg', { className: c, width: size, height: size, viewBox: v, 'aria-hidden': true }, h('circle', { cx: 5, cy: 5, r: 4.5 }));
    if (s === 'idle') return h('svg', { className: c, width: size, height: size, viewBox: v, 'aria-hidden': true }, h('rect', { x: 1, y: 1, width: 3, height: 8, rx: 0.5 }), h('rect', { x: 6, y: 1, width: 3, height: 8, rx: 0.5 }));
    if (s === 'offline') return h('svg', { className: c + ' fl-glyph--stroke', width: size, height: size, viewBox: v, 'aria-hidden': true }, h('circle', { cx: 5, cy: 5, r: 3.75, strokeWidth: 1.5 }));
    if (s === 'alert') return h('svg', { className: c, width: size, height: size, viewBox: v, 'aria-hidden': true }, h('path', { d: 'M5 0.5 L9.6 9.2 L0.4 9.2 Z' }));
    return h('svg', { className: c, width: size, height: size, viewBox: v, 'aria-hidden': true }, h('rect', { x: 1, y: 1, width: 8, height: 8, rx: 1 }));
  }

  function Button(props) {
    var variant = props.variant || 'primary';
    var size = props.size || 'md';
    return h('button', {
      type: props.type || 'button',
      className: cx('fl-btn', 'fl-btn--' + variant, 'fl-btn--' + size, props.className),
      disabled: props.disabled,
      onClick: props.onClick,
      'aria-label': props['aria-label']
    }, props.icon ? h('span', { className: 'fl-btn__icon', 'aria-hidden': true }, props.icon) : null,
       props.children ? h('span', null, props.children) : null);
  }

  function StatusBadge(props) {
    var s = props.status || 'moving';
    return h('span', { className: cx('fl-badge', props.size === 'sm' && 'fl-badge--sm', props.className) },
      h(StatusGlyph, { status: s, size: props.size === 'sm' ? 8 : 10 }),
      h('span', null, props.label || STATUS_LABELS[s]));
  }

  function MarkerGlyph(props) {
    var s = props.status;
    if (s === 'moving') return h('path', { className: 'fl-marker__glyph', d: 'M14 7 L19 19 L14 16.2 L9 19 Z', transform: 'rotate(' + (props.heading || 0) + ' 14 14)' });
    if (s === 'idle') return h('g', { className: 'fl-marker__glyph' }, h('rect', { x: 10, y: 9, width: 3, height: 10, rx: 0.5 }), h('rect', { x: 15, y: 9, width: 3, height: 10, rx: 0.5 }));
    if (s === 'offline') return h('rect', { className: 'fl-marker__glyph', x: 9, y: 12.75, width: 10, height: 2.5, rx: 1 });
    if (s === 'alert') return h('g', { className: 'fl-marker__glyph' }, h('rect', { x: 12.6, y: 7.5, width: 2.8, height: 8.5, rx: 1 }), h('circle', { cx: 14, cy: 19.5, r: 1.6 }));
    return h('rect', { className: 'fl-marker__glyph', x: 10, y: 10, width: 8, height: 8, rx: 1 });
  }

  function VehicleMarker(props) {
    var s = props.status || 'moving';
    var label = (props.plate || '') + ' · ' + STATUS_LABELS[s];
    return h('button', {
      type: 'button',
      className: cx('fl-marker', 'fl-marker--' + s, props.selected && 'is-selected', props.className),
      onClick: props.onClick,
      'aria-label': label,
      'aria-pressed': !!props.selected,
      title: label
    },
      h('svg', { className: 'fl-marker__pin', width: 28, height: 28, viewBox: '0 0 28 28', 'aria-hidden': true },
        h('circle', { className: 'fl-marker__body', cx: 14, cy: 14, r: 12 }),
        h(MarkerGlyph, { status: s, heading: props.heading })),
      props.plate && props.showLabel !== false ? h('span', { className: 'fl-marker__label' }, props.plate) : null);
  }

  function FleetTable(props) {
    var rows = props.rows || [];
    return h('div', { className: cx('fl-table-wrap', props.className) },
      h('table', { className: 'fl-table' },
        h('thead', null, h('tr', null,
          h('th', null, 'Unidad'),
          h('th', null, 'Remolque'),
          h('th', null, 'Conductor'),
          h('th', null, 'Estado'),
          h('th', { className: 'is-num' }, 'Velocidad'),
          h('th', null, 'Último reporte'))),
        h('tbody', null, rows.map(function (r) {
          var sel = r.id === props.selectedId;
          return h('tr', {
            key: r.id,
            className: sel ? 'is-selected' : null,
            tabIndex: props.onSelect ? 0 : undefined,
            'aria-selected': props.onSelect ? sel : undefined,
            onClick: props.onSelect ? function () { props.onSelect(r.id); } : undefined,
            onKeyDown: props.onSelect ? function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); props.onSelect(r.id); } } : undefined
          },
            h('td', null, h('div', { className: 'fl-cell-stack' }, h('span', { className: 'fl-data' }, r.plate), h('span', { className: 'fl-muted' }, r.type))),
            h('td', null, r.trailer ? h('span', { className: 'fl-data' }, r.trailer) : h('span', { className: 'fl-muted' }, 'Sin enganche')),
            h('td', null, r.driver || h('span', { className: 'fl-muted' }, 'Sin asignar')),
            h('td', null, h(StatusBadge, { status: r.status, size: 'sm' })),
            h('td', { className: 'is-num' }, h('span', { className: 'fl-data' }, r.speed == null ? '—' : r.speed + ' km/h')),
            h('td', null, h('span', { className: cx('fl-muted', r.status === 'offline' && 'fl-text-offline') }, r.lastReport)));
        }))),
      rows.length === 0 ? h('div', { className: 'fl-empty' }, props.emptyText || 'No hay unidades que coincidan con el filtro.') : null);
  }

  var STOP_LABEL = { done: 'Completada', current: 'En curso', pending: 'Pendiente', late: 'Retrasada' };

  function RoutePanel(props) {
    var r = props.route || {};
    var stops = r.stops || [];
    var done = stops.filter(function (s) { return s.status === 'done'; }).length;
    var pct = stops.length ? Math.round((done / stops.length) * 100) : 0;
    var late = r.delayMin && r.delayMin > 0;
    return h('section', { className: cx('fl-route', props.className), 'aria-label': 'Ruta ' + (r.code || '') },
      h('header', { className: 'fl-route__head' },
        h('div', { className: 'fl-route__title' },
          h('span', { className: 'fl-data fl-muted' }, r.code),
          h('h2', { className: 'fl-route__name' }, r.origin + ' → ' + r.destination)),
        h(StatusBadge, { status: late ? 'idle' : 'moving', label: late ? 'Retrasada ' + r.delayMin + ' min' : 'A tiempo', size: 'sm' })),
      h('dl', { className: 'fl-route__meta' },
        h('div', null, h('dt', null, 'Vehículo'), h('dd', { className: 'fl-data' }, r.vehicle)),
        h('div', null, h('dt', null, 'Remolque'), h('dd', { className: 'fl-data' }, r.trailer || '—')),
        h('div', null, h('dt', null, 'Conductor'), h('dd', null, r.driver)),
        h('div', null, h('dt', null, 'ETA final'), h('dd', { className: 'fl-data' }, r.etaFinal))),
      h('div', { className: 'fl-route__progress', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': done + ' de ' + stops.length + ' paradas' },
        h('div', { className: 'fl-route__bar' }, h('span', { style: { width: pct + '%' } })),
        h('span', { className: 'fl-muted' }, done + ' de ' + stops.length + ' paradas')),
      h('ol', { className: 'fl-stops' }, stops.map(function (s, i) {
        return h('li', { key: i, className: 'fl-stop fl-stop--' + s.status },
          h('span', { className: 'fl-stop__node', 'aria-hidden': true }),
          h('div', { className: 'fl-stop__body' },
            h('span', { className: 'fl-stop__name' }, s.name),
            h('span', { className: 'fl-muted' }, STOP_LABEL[s.status] + (s.note ? ' · ' + s.note : ''))),
          h('span', { className: 'fl-data fl-stop__eta' }, s.eta));
      })),
      props.actions ? h('footer', { className: 'fl-route__foot' }, props.actions) : null);
  }


  /* ---- Icon ---- */
  var ICONS = {"truck":[["rect",{"x":3,"y":6,"width":11,"height":9,"rx":1}],["path",{"d":"M14 9h4l3 3.5V15h-7"}],["circle",{"cx":7.5,"cy":17.5,"r":2}],["circle",{"cx":17.5,"cy":17.5,"r":2}]],"trailer":[["rect",{"x":2,"y":6,"width":16,"height":9,"rx":1}],["path",{"d":"M18 12h4"}],["circle",{"cx":7,"cy":17.5,"r":2}],["circle",{"cx":12,"cy":17.5,"r":2}]],"driver":[["circle",{"cx":12,"cy":8,"r":3.5}],["path",{"d":"M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"}]],"route":[["circle",{"cx":6,"cy":18,"r":2}],["circle",{"cx":18,"cy":4,"r":2}],["path",{"d":"M8 18h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8"}]],"map-pin":[["path",{"d":"M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"}],["circle",{"cx":12,"cy":10,"r":2.5}]],"map":[["path",{"d":"M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"}],["path",{"d":"M9 4v13.5M15 6.5V20"}]],"geofence":[["path",{"d":"M4.5 8.5L11 3.5l8.5 3.5-1.5 10-8.5 3.5z"}],["circle",{"cx":4.5,"cy":8.5,"r":1.75,"fill":"currentColor","stroke":"none"}],["circle",{"cx":11,"cy":3.5,"r":1.75,"fill":"currentColor","stroke":"none"}],["circle",{"cx":19.5,"cy":7,"r":1.75,"fill":"currentColor","stroke":"none"}],["circle",{"cx":18,"cy":17,"r":1.75,"fill":"currentColor","stroke":"none"}],["circle",{"cx":9.5,"cy":20.5,"r":1.75,"fill":"currentColor","stroke":"none"}]],"alert":[["path",{"d":"M12 3.5L21.5 20h-19z"}],["path",{"d":"M12 10v4.5"}],["path",{"d":"M12 17.25v.01","strokeWidth":2.2}]],"fuel":[["path",{"d":"M4 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3 20h11M7 8h3M13 9h3l2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3"}]],"wrench":[["path",{"d":"M14.5 4a4.5 4.5 0 0 0-4.2 6.1L4 16.4 7.6 20l6.3-6.3A4.5 4.5 0 0 0 20 9.5l-2.7 2.7-3.3-.7-.7-3.3L16 5.5A4.5 4.5 0 0 0 14.5 4z"}]],"clock":[["circle",{"cx":12,"cy":12,"r":8.5}],["path",{"d":"M12 7.5V12l3 2"}]],"document":[["path",{"d":"M6 3h8l4 4v14H6z"}],["path",{"d":"M14 3v4h4M9 12h6M9 16h6"}]],"search":[["circle",{"cx":11,"cy":11,"r":6}],["path",{"d":"M15.5 15.5L20 20"}]],"filter":[["path",{"d":"M4 5h16l-6 7.5V19l-4-2v-4.5z"}]],"plus":[["path",{"d":"M12 5v14M5 12h14"}]],"close":[["path",{"d":"M6 6l12 12M18 6L6 18"}]],"chevron-right":[["path",{"d":"M9 6l6 6-6 6"}]],"chevron-down":[["path",{"d":"M6 9l6 6 6-6"}]],"phone":[["path",{"d":"M6.5 3.5h3l1.5 4-2 1.5a10 10 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"}]],"signal-off":[["circle",{"cx":12,"cy":12,"r":3}],["path",{"d":"M12 3v3M12 18v3M3 12h3M18 12h3M4 4l16 16"}]],"layers":[["path",{"d":"M12 4l9 5-9 5-9-5z"}],["path",{"d":"M3 14l9 5 9-5"}]],"dashboard":[["rect",{"x":4,"y":4,"width":7,"height":7,"rx":1}],["rect",{"x":13,"y":4,"width":7,"height":4,"rx":1}],["rect",{"x":13,"y":10,"width":7,"height":10,"rx":1}],["rect",{"x":4,"y":13,"width":7,"height":7,"rx":1}]],"settings":[["circle",{"cx":12,"cy":12,"r":3}],["path",{"d":"M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"}]],"link":[["path",{"d":"M10 14l4-4"}],["path",{"d":"M8.5 11.5L6.3 13.7a3.2 3.2 0 0 0 4.5 4.5l2.2-2.2M15.5 12.5l2.2-2.2a3.2 3.2 0 0 0-4.5-4.5L11 8"}]]};

  function Icon(props) {
    var els = ICONS[props.name];
    if (!els) return null;
    var size = props.size || 20;
    return h('svg', {
      className: cx('fl-icon', props.className), width: size, height: size, viewBox: '0 0 24 24',
      fill: 'none', stroke: 'currentColor', strokeWidth: props.strokeWidth || 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      role: props.label ? 'img' : undefined, 'aria-label': props.label, 'aria-hidden': props.label ? undefined : true
    }, els.map(function (e, i) { return h(e[0], Object.assign({ key: i }, e[1])); }));
  }

  /* ---- Form fields ---- */
  var uid = 0;
  function useId(given) { var r = React.useRef(null); if (r.current === null) r.current = given || ('fl-f' + (++uid)); return r.current; }

  function FieldShell(props) {
    return h('div', { className: cx('fl-field', props.error && 'has-error', props.className) },
      h('label', { className: 'fl-field__label', htmlFor: props.id }, props.label, props.required ? h('span', { className: 'fl-field__req', 'aria-hidden': true }, ' *') : null),
      props.children,
      props.error
        ? h('span', { className: 'fl-field__msg fl-field__msg--error', id: props.id + '-msg' }, h(Icon, { name: 'alert', size: 14 }), props.error)
        : props.hint ? h('span', { className: 'fl-field__msg', id: props.id + '-msg' }, props.hint) : null);
  }

  function TextField(props) {
    var id = useId(props.id);
    var describedBy = (props.error || props.hint) ? id + '-msg' : undefined;
    return h(FieldShell, { id: id, label: props.label, hint: props.hint, error: props.error, required: props.required, className: props.className },
      h('div', { className: cx('fl-input', props.disabled && 'is-disabled') },
        props.icon ? h(Icon, { name: props.icon, size: 16, className: 'fl-input__icon' }) : null,
        h('input', {
          id: id, type: props.type || 'text', value: props.value, defaultValue: props.defaultValue, placeholder: props.placeholder,
          disabled: props.disabled, required: props.required, inputMode: props.inputMode,
          className: props.mono ? 'fl-data' : undefined,
          'aria-invalid': props.error ? true : undefined, 'aria-describedby': describedBy,
          onChange: props.onChange ? function (e) { props.onChange(e.target.value); } : undefined
        }),
        props.suffix ? h('span', { className: 'fl-input__suffix' }, props.suffix) : null));
  }

  function Select(props) {
    var id = useId(props.id);
    var describedBy = (props.error || props.hint) ? id + '-msg' : undefined;
    return h(FieldShell, { id: id, label: props.label, hint: props.hint, error: props.error, required: props.required, className: props.className },
      h('div', { className: cx('fl-input fl-select', props.disabled && 'is-disabled') },
        h('select', {
          id: id, value: props.value, defaultValue: props.value === undefined ? (props.defaultValue || '') : undefined,
          disabled: props.disabled, required: props.required,
          'aria-invalid': props.error ? true : undefined, 'aria-describedby': describedBy,
          onChange: props.onChange ? function (e) { props.onChange(e.target.value); } : undefined
        },
          props.placeholder ? h('option', { value: '', disabled: true }, props.placeholder) : null,
          (props.options || []).map(function (o) { return h('option', { key: o.value, value: o.value }, o.label); })),
        h(Icon, { name: 'chevron-down', size: 16, className: 'fl-select__chevron' })));
  }

  /* ---- ClusterMarker ---- */
  function ClusterMarker(props) {
    var n = props.count || 0;
    var size = n < 10 ? 32 : n < 100 ? 40 : 48;
    return h('button', {
      type: 'button', className: cx('fl-cluster', props.hasAlert && 'has-alert', props.className),
      style: { width: size, height: size }, onClick: props.onClick,
      'aria-label': n + ' unidades' + (props.hasAlert ? ', incluye alertas' : '') + '. Acercar'
    }, h('span', { className: 'fl-data' }, n > 999 ? '999+' : n),
       props.hasAlert ? h('span', { className: 'fl-cluster__alert', 'aria-hidden': true }, '!') : null);
  }

  /* ---- SideNav ---- */
  function SideNav(props) {
    var items = props.items || [];
    return h('nav', { className: cx('fl-nav', props.collapsed && 'is-collapsed', props.className), 'aria-label': 'Navegación principal' },
      h('div', { className: 'fl-nav__brand' }, h('span', { className: 'fl-nav__mark', 'aria-hidden': true }), props.collapsed ? null : h('span', null, props.productName || 'Flota')),
      h('ul', { className: 'fl-nav__list' }, items.map(function (it) {
        var active = it.id === props.activeId;
        return h('li', { key: it.id },
          h('a', {
            href: it.href || '#', className: cx('fl-nav__item', active && 'is-active'), 'aria-current': active ? 'page' : undefined,
            title: props.collapsed ? it.label : undefined,
            onClick: props.onSelect ? function (e) { e.preventDefault(); props.onSelect(it.id); } : undefined
          },
            h(Icon, { name: it.icon, size: 20 }),
            props.collapsed ? null : h('span', { className: 'fl-nav__label' }, it.label),
            it.count ? h('span', { className: cx('fl-nav__count', it.countTone === 'alert' && 'is-alert'), 'aria-label': it.count + (it.countTone === 'alert' ? ' alertas' : '') }, it.count) : null));
      })),
      props.footer ? h('div', { className: 'fl-nav__foot' }, props.footer) : null);
  }

  window.Flota = { Button: Button, StatusBadge: StatusBadge, VehicleMarker: VehicleMarker, FleetTable: FleetTable, RoutePanel: RoutePanel, Icon: Icon, TextField: TextField, Select: Select, ClusterMarker: ClusterMarker, SideNav: SideNav, ICON_NAMES: Object.keys(ICONS), STATUS_LABELS: STATUS_LABELS };
})();
