import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import StatusBadge from './StatusBadge.vue'

const cases = [
  ['moving', 'En movimiento', 'circle', 1],
  ['idle', 'Detenido', 'rect', 2],
  ['offline', 'Sin señal', 'circle', 1],
  ['alert', 'Alerta', 'path', 1],
  ['maintenance', 'Mantenimiento', 'rect', 1],
] as const

describe('StatusBadge', () => {
  it.each(cases)('%s: texto, clase y forma', (status, text, tag, n) => {
    const w = mount(StatusBadge, { props: { status } })
    expect(w.classes()).toContain('fl-badge')
    expect(w.text()).toBe(text)
    const g = w.get(`svg.fl-glyph--${status}`)
    expect(g.findAll(tag)).toHaveLength(n)
    expect(g.classes().includes('fl-glyph--stroke')).toBe(status === 'offline')
  })
  it('label reemplaza el texto; sm reduce badge y glifo', () => {
    const w = mount(StatusBadge, { props: { status: 'idle', label: 'Parado', size: 'sm' } })
    expect(w.text()).toBe('Parado')
    expect(w.classes()).toContain('fl-badge--sm')
    expect(w.get('svg').attributes('width')).toBe('8')
  })
})
