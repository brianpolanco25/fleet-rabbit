<script setup lang="ts">
import { ICONS } from './icons'
import type { IconName } from './types'

const { name, size = 20, strokeWidth = 1.5, label } = defineProps<{
  name: IconName; size?: number; strokeWidth?: number; label?: string
}>()
</script>

<template>
  <svg
    v-if="ICONS[name]" class="fl-icon" :width="size" :height="size" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" :stroke-width="strokeWidth" stroke-linecap="round" stroke-linejoin="round"
    :role="label ? 'img' : undefined" :aria-label="label" :aria-hidden="label ? undefined : 'true'"
  >
    <component :is="el[0]" v-for="(el, i) in ICONS[name]" :key="i" v-bind="el[1]" />
  </svg>
</template>
