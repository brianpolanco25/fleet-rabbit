<script setup lang="ts">
import { useId } from 'vue'
import Icon from './Icon.vue'
import type { IconName } from './types'

const props = withDefaults(defineProps<{
  label: string; placeholder?: string; hint?: string; error?: string; required?: boolean
  disabled?: boolean; mono?: boolean; suffix?: string; icon?: IconName; type?: string
  inputmode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'search' | 'email'; id?: string
}>(), { type: 'text' })
defineOptions({ inheritAttrs: false }) // autocomplete etc. van al <input>
const model = defineModel<string>()
const id = props.id ?? useId()
</script>

<template>
  <div :class="['fl-field', error && 'has-error']">
    <label class="fl-field__label" :for="id">{{ label }}<span v-if="required" class="fl-field__req" aria-hidden="true"> *</span></label>
    <div :class="['fl-input', disabled && 'is-disabled']">
      <Icon v-if="icon" :name="icon" :size="16" class="fl-input__icon" />
      <input
        :id="id" v-model="model" :type="type" :placeholder="placeholder" :disabled="disabled" :required="required"
        :inputmode="inputmode" :class="mono ? 'fl-data' : undefined" v-bind="$attrs"
        :aria-invalid="error ? 'true' : undefined" :aria-describedby="error || hint ? `${id}-msg` : undefined"
      />
      <span v-if="suffix" class="fl-input__suffix">{{ suffix }}</span>
    </div>
    <span v-if="error" :id="`${id}-msg`" class="fl-field__msg fl-field__msg--error"><Icon name="alert" :size="14" />{{ error }}</span>
    <span v-else-if="hint" :id="`${id}-msg`" class="fl-field__msg">{{ hint }}</span>
  </div>
</template>
