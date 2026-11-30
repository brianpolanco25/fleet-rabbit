import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import Select from './Select.vue'

const options = [{ value: 'a', label: 'Ana' }, { value: 'b', label: 'Beto' }]

describe('Select', () => {
  it('estructura, placeholder deshabilitado, opciones y chevron', () => {
    const w = mount(Select, { props: { label: 'Conductor', options, placeholder: 'Selecciona un conductor', id: 's' } })
    expect(w.find('.fl-input.fl-select select#s').exists()).toBe(true)
    expect(w.get('label').attributes('for')).toBe('s')
    const ph = w.get('option[value=""]')
    expect(ph.attributes('disabled')).toBeDefined()
    expect(ph.text()).toBe('Selecciona un conductor')
    expect(w.findAll('option').map((o) => o.text())).toEqual(['Selecciona un conductor', 'Ana', 'Beto'])
    expect(w.find('svg.fl-select__chevron').exists()).toBe(true)
  })
  it('v-model: setValue emite update:modelValue', async () => {
    const w = mount(Select, { props: { label: 'x', options } })
    await w.get('select').setValue('b')
    expect(w.emitted('update:modelValue')![0]).toEqual(['b'])
  })
  it('error igual que TextField', () => {
    const w = mount(Select, { props: { label: 'x', options, id: 's', error: 'Elige uno.' } })
    expect(w.classes()).toContain('has-error')
    expect(w.get('.fl-field__msg--error').text()).toBe('Elige uno.')
    expect(w.get('select').attributes('aria-invalid')).toBe('true')
    expect(w.get('select').attributes('aria-describedby')).toBe('s-msg')
  })
})
