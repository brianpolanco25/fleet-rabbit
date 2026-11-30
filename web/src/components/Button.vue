<script setup lang="ts">
import Icon from './Icon.vue'
import type { IconName } from './types'

const { variant = 'primary', size = 'md', type = 'button', icon, disabled } = defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  icon?: IconName
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
}>()
</script>

<template>
  <button :type="type" :class="['fl-btn', `fl-btn--${variant}`, `fl-btn--${size}`]" :disabled="disabled">
    <span v-if="icon" class="fl-btn__icon" aria-hidden="true"><Icon :name="icon" :size="16" /></span>
    <span v-if="$slots.default"><slot /></span>
  </button>
</template>
