import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import Button from './Button.vue'

describe('Button', () => {
  it('clases y tipo por defecto, texto en span', () => {
    const w = mount(Button, { slots: { default: 'Despachar' } })
    expect(w.classes()).toEqual(['fl-btn', 'fl-btn--primary', 'fl-btn--md'])
    expect(w.attributes('type')).toBe('button')
    expect(w.get('span').text()).toBe('Despachar')
  })
  it('icon pone svg de 16 px dentro de span.fl-btn__icon', () => {
    const w = mount(Button, { props: { icon: 'plus', variant: 'danger', size: 'sm' }, slots: { default: 'Nuevo' } })
    expect(w.classes()).toContain('fl-btn--danger')
    expect(w.classes()).toContain('fl-btn--sm')
    const i = w.get('span.fl-btn__icon')
    expect(i.attributes('aria-hidden')).toBe('true')
    expect(i.get('svg.fl-icon').attributes('width')).toBe('16')
  })
  it('disabled y click', async () => {
    const w = mount(Button, { props: { disabled: true } })
    expect(w.attributes('disabled')).toBeDefined()
    const b = mount(Button)
    await b.trigger('click')
    expect(b.emitted('click')).toHaveLength(1)
  })
})
