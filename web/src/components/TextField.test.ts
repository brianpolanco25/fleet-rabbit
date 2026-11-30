import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TextField from './TextField.vue'

describe('TextField', () => {
  it('label enlazado al input, requerido, hint, mono y sufijo', () => {
    const w = mount(TextField, { props: { label: 'Placa', id: 'p', required: true, hint: 'Sin guiones', mono: true, suffix: 'km' } })
    expect(w.find('div.fl-field').exists()).toBe(true)
    expect(w.get('label.fl-field__label').attributes('for')).toBe('p')
    expect(w.get('input#p').classes()).toContain('fl-data')
    expect(w.get('.fl-field__req').text()).toBe('*')
    expect(w.get('.fl-field__msg').text()).toBe('Sin guiones')
    expect(w.get('input').attributes('aria-describedby')).toBe('p-msg')
    expect(w.get('.fl-input__suffix').text()).toBe('km')
  })
  it('error: has-error, ícono, aria-invalid y reemplaza hint', () => {
    const w = mount(TextField, { props: { label: 'Correo', id: 'c', hint: 'h', error: 'Escribe tu correo.' } })
    expect(w.classes()).toContain('has-error')
    const m = w.get('.fl-field__msg--error')
    expect(m.text()).toBe('Escribe tu correo.')
    expect(m.find('svg.fl-icon').exists()).toBe(true)
    expect(w.get('input').attributes('aria-invalid')).toBe('true')
    expect(w.get('input').attributes('aria-describedby')).toBe('c-msg')
    expect(w.text()).not.toContain('h Escribe')
  })
  it('v-model: escribir emite update:modelValue', async () => {
    const w = mount(TextField, { props: { label: 'x' } })
    await w.get('input').setValue('hola')
    expect(w.emitted('update:modelValue')![0]).toEqual(['hola'])
  })
  it('icono opcional', () => {
    expect(mount(TextField, { props: { label: 'x', icon: 'search' } }).find('.fl-input__icon').exists()).toBe(true)
  })
})
