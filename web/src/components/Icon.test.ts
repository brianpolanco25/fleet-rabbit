import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import Icon from './Icon.vue'

describe('Icon', () => {
  it('renderiza svg.fl-icon con los elementos del set', () => {
    const w = mount(Icon, { props: { name: 'truck' } })
    const svg = w.get('svg.fl-icon')
    expect(svg.attributes('width')).toBe('20')
    expect(svg.attributes('stroke-width')).toBe('1.5')
    expect(svg.attributes('stroke')).toBe('currentColor')
    expect(svg.findAll('rect')).toHaveLength(1)
    expect(svg.findAll('path')).toHaveLength(1)
    expect(svg.findAll('circle')).toHaveLength(2)
  })
  it('aria-hidden sin label y role=img con label', () => {
    expect(mount(Icon, { props: { name: 'map' } }).get('svg').attributes('aria-hidden')).toBe('true')
    const s = mount(Icon, { props: { name: 'map', label: 'Mapa' } }).get('svg')
    expect(s.attributes('role')).toBe('img')
    expect(s.attributes('aria-label')).toBe('Mapa')
    expect(s.attributes('aria-hidden')).toBeUndefined()
  })
  it('nombre desconocido no renderiza nada', () => {
    expect(mount(Icon, { props: { name: 'nope' as never } }).html()).toBe('<!--v-if-->')
  })
})
