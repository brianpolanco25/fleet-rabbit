<script setup lang="ts">
import { useId } from 'vue'
import Icon from './Icon.vue'
import type { SelectOption } from './types'

const props = defineProps<{
  label: string; options: SelectOption[]; placeholder?: string; hint?: string; error?: string
  required?: boolean; disabled?: boolean; id?: string
}>()
const model = defineModel<string>({ default: '' })
const id = props.id ?? useId()
</script>

<template>
  <div :class="['fl-field', error && 'has-error']">
    <label class="fl-field__label" :for="id">{{ label }}<span v-if="required" class="fl-field__req" aria-hidden="true"> *</span></label>
    <div :class="['fl-input', 'fl-select', disabled && 'is-disabled']">
      <select
        :id="id" v-model="model" :disabled="disabled" :required="required"
        :aria-invalid="error ? 'true' : undefined" :aria-describedby="error || hint ? `${id}-msg` : undefined"
      >
        <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
        <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <Icon name="chevron-down" :size="16" class="fl-select__chevron" />
    </div>
    <span v-if="error" :id="`${id}-msg`" class="fl-field__msg fl-field__msg--error"><Icon name="alert" :size="14" />{{ error }}</span>
    <span v-else-if="hint" :id="`${id}-msg`" class="fl-field__msg">{{ hint }}</span>
  </div>
</template>
