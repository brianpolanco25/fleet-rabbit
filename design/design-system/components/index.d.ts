import type { ReactNode } from 'react';

/** Estado operativo de una unidad (vehículo o remolque). */
export type UnitStatus = 'moving' | 'idle' | 'offline' | 'alert' | 'maintenance';

export interface ButtonProps {
  /** primary: una acción principal por vista. secondary: acciones comunes. ghost: acciones terciarias en tablas/paneles. danger: acciones destructivas (cancelar ruta, dar de baja). */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  /** md (36px) por defecto; sm (28px) dentro de tablas y paneles flotantes. */
  size?: 'sm' | 'md';
  /** Ícono de 16px antes del texto. */
  icon?: ReactNode;
  /** Texto del botón: un verbo concreto ("Despachar", "Asignar conductor"). */
  children?: ReactNode;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: (e: unknown) => void;
  /** Obligatorio si el botón solo lleva ícono. */
  'aria-label'?: string;
  className?: string;
}

export interface StatusBadgeProps {
  status: UnitStatus;
  /** Reemplaza la etiqueta por defecto (En movimiento, Detenido, Sin señal, Alerta, Mantenimiento). */
  label?: string;
  /** sm (20px) en tablas; md (24px) en fichas. */
  size?: 'sm' | 'md';
  className?: string;
}

export interface VehicleMarkerProps {
  status: UnitStatus;
  /** Rumbo en grados (0 = norte). Solo se dibuja con status "moving". */
  heading?: number;
  /** Placa mostrada en la etiqueta y en el nombre accesible. */
  plate?: string;
  /** Muestra la etiqueta de placa bajo el marcador (true por defecto). */
  showLabel?: boolean;
  /** Unidad seguida/seleccionada: halo y etiqueta en accent. */
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export interface FleetRow {
  id: string;
  plate: string;
  /** Tipo de unidad: "Cabezote", "Camión 5 ton", "Liviano"… */
  type: string;
  /** Placa o número económico del remolque enganchado. */
  trailer?: string;
  driver?: string;
  status: UnitStatus;
  /** km/h; null si no hay dato. */
  speed?: number | null;
  /** Texto relativo ya formateado: "hace 2 min". */
  lastReport: string;
}

export interface FleetTableProps {
  rows: FleetRow[];
  selectedId?: string;
  /** Si se pasa, las filas son seleccionables con clic, Enter o Espacio. */
  onSelect?: (id: string) => void;
  emptyText?: string;
  className?: string;
}

export interface RouteStop {
  name: string;
  /** Hora 24 h: "14:05". */
  eta: string;
  status: 'done' | 'current' | 'pending' | 'late';
  /** Detalle corto: "Descarga 40 min", "+18 min". */
  note?: string;
}

export interface RoutePanelProps {
  route: {
    code: string;
    origin: string;
    destination: string;
    vehicle: string;
    trailer?: string;
    driver: string;
    etaFinal: string;
    /** Minutos de retraso sobre lo planificado; > 0 marca la ruta como retrasada. */
    delayMin?: number;
    stops: RouteStop[];
  };
  /** Botones (Flota.Button size="sm") en el pie del panel. */
  actions?: ReactNode;
  className?: string;
}

export type IconName = 'truck' | 'trailer' | 'driver' | 'route' | 'map-pin' | 'map' | 'geofence' | 'alert' | 'fuel' | 'wrench' | 'clock' | 'document' | 'search' | 'filter' | 'plus' | 'close' | 'chevron-right' | 'chevron-down' | 'phone' | 'signal-off' | 'layers' | 'dashboard' | 'settings' | 'link';

export interface IconProps {
  name: IconName;
  /** 16 en campos y botones sm, 20 en navegación (por defecto), 24 en encabezados. */
  size?: number;
  strokeWidth?: number;
  /** Nombre accesible; sin él el ícono queda aria-hidden. */
  label?: string;
  className?: string;
}

export interface TextFieldProps {
  label: string;
  value?: string;
  defaultValue?: string;
  /** Recibe el valor del campo, no el evento. */
  onChange?: (value: string) => void;
  placeholder?: string;
  hint?: string;
  /** Mensaje de error; reemplaza a hint y marca el campo inválido. */
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Fuente monoespaciada para placas, IMEI, VIN, kilometraje. */
  mono?: boolean;
  /** Unidad a la derecha: "km", "ton", "L". */
  suffix?: string;
  icon?: IconName;
  type?: string;
  inputMode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'search' | 'email';
  id?: string;
  className?: string;
}

export interface SelectOption { value: string; label: string; }

export interface SelectProps {
  label: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Texto de la opción vacía: "Sin enganche", "Selecciona un conductor". */
  placeholder?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export interface ClusterMarkerProps {
  count: number;
  /** Alguna unidad del grupo está en alerta. */
  hasAlert?: boolean;
  /** Acerca el mapa a los límites del grupo. */
  onClick?: () => void;
  className?: string;
}

export interface SideNavItem {
  id: string;
  label: string;
  icon: IconName;
  href?: string;
  count?: number;
  /** "alert" pinta el contador en status-alert (solo para Alertas). */
  countTone?: 'neutral' | 'alert';
}

export interface SideNavProps {
  items: SideNavItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  /** 56px, solo íconos; los contadores neutros se ocultan. */
  collapsed?: boolean;
  productName?: string;
  footer?: ReactNode;
  className?: string;
}

export declare const ICON_NAMES: IconName[];
export declare function Icon(props: IconProps): JSX.Element | null;
export declare function TextField(props: TextFieldProps): JSX.Element;
export declare function Select(props: SelectProps): JSX.Element;
export declare function ClusterMarker(props: ClusterMarkerProps): JSX.Element;
export declare function SideNav(props: SideNavProps): JSX.Element;
export declare function Button(props: ButtonProps): JSX.Element;
export declare function StatusBadge(props: StatusBadgeProps): JSX.Element;
export declare function VehicleMarker(props: VehicleMarkerProps): JSX.Element;
export declare function FleetTable(props: FleetTableProps): JSX.Element;
export declare function RoutePanel(props: RoutePanelProps): JSX.Element;
