import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SideNav from './SideNav.vue'
import type { SideNavItem } from './types'

const items: SideNavItem[] = [
  { id: 'mapa', label: 'Mapa en vivo', icon: 'map', href: '/mapa' },
  { id: 'alertas', label: 'Alertas', icon: 'alert', count: 3, countTone: 'alert' },
]

describe('SideNav', () => {
  it('nav con marca e ítems con ícono y etiqueta', () => {
    const w = mount(SideNav, { props: { items } })
    expect(w.get('nav.fl-nav').attributes('aria-label')).toBe('Navegación principal')
    expect(w.get('.fl-nav__brand').text()).toBe('fleet-rabbit')
    expect(w.findAll('a.fl-nav__item')).toHaveLength(2)
    expect(w.get('a.fl-nav__item svg.fl-icon').attributes('width')).toBe('20')
    expect(w.get('.fl-nav__label').text()).toBe('Mapa en vivo')
  })
  it('activo y contador de alertas', () => {
    const w = mount(SideNav, { props: { items, activeId: 'mapa' } })
    const a = w.get('a.is-active')
    expect(a.attributes('aria-current')).toBe('page')
    expect(a.text()).toContain('Mapa en vivo')
    const c = w.get('.fl-nav__count')
    expect(c.classes()).toContain('is-alert')
    expect(c.attributes('aria-label')).toBe('3 alertas')
    expect(c.text()).toBe('3')
  })
  it('collapsed oculta textos y pone title', () => {
    const w = mount(SideNav, { props: { items, collapsed: true } })
    expect(w.classes()).toContain('is-collapsed')
    expect(w.find('.fl-nav__label').exists()).toBe(false)
    expect(w.text()).not.toContain('fleet-rabbit')
    expect(w.get('a.fl-nav__item').attributes('title')).toBe('Mapa en vivo')
  })
  it('clic con onSelect evita la navegación y llama con el id', async () => {
    const onSelect = vi.fn()
    const w = mount(SideNav, { props: { items, onSelect } })
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true })
    w.get('a.fl-nav__item').element.dispatchEvent(ev)
    expect(onSelect).toHaveBeenCalledWith('mapa')
    expect(ev.defaultPrevented).toBe(true)
  })
  it('footer slot', () => {
    const w = mount(SideNav, { props: { items }, slots: { footer: '<b>pie</b>' } })
    expect(w.get('.fl-nav__foot').text()).toBe('pie')
  })
})
