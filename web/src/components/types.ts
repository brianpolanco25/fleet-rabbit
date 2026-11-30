export type UnitStatus = 'moving' | 'idle' | 'offline' | 'alert' | 'maintenance'

export type IconName = 'truck' | 'trailer' | 'driver' | 'route' | 'map-pin' | 'map' | 'geofence' | 'alert' | 'fuel' | 'wrench' | 'clock' | 'document' | 'search' | 'filter' | 'plus' | 'close' | 'chevron-right' | 'chevron-down' | 'phone' | 'signal-off' | 'layers' | 'dashboard' | 'settings' | 'link'

export interface SideNavItem {
  id: string
  label: string
  icon: IconName
  href?: string
  count?: number
  countTone?: 'neutral' | 'alert'
}

export interface SelectOption { value: string; label: string }
