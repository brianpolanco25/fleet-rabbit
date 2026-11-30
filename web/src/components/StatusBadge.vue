<script setup lang="ts">
import { STATUS_LABELS } from './icons'
import type { UnitStatus } from './types'

const { status, label, size } = defineProps<{ status: UnitStatus; label?: string; size?: 'sm' | 'md' }>()
</script>

<template>
  <span :class="['fl-badge', size === 'sm' && 'fl-badge--sm']">
    <svg
      :class="['fl-glyph', `fl-glyph--${status}`, status === 'offline' && 'fl-glyph--stroke']"
      :width="size === 'sm' ? 8 : 10" :height="size === 'sm' ? 8 : 10" viewBox="0 0 10 10" aria-hidden="true"
    >
      <circle v-if="status === 'moving'" cx="5" cy="5" r="4.5" />
      <template v-else-if="status === 'idle'">
        <rect x="1" y="1" width="3" height="8" rx="0.5" /><rect x="6" y="1" width="3" height="8" rx="0.5" />
      </template>
      <circle v-else-if="status === 'offline'" cx="5" cy="5" r="3.75" stroke-width="1.5" />
      <path v-else-if="status === 'alert'" d="M5 0.5 L9.6 9.2 L0.4 9.2 Z" />
      <rect v-else x="1" y="1" width="8" height="8" rx="1" />
    </svg>
    <span>{{ label || STATUS_LABELS[status] }}</span>
  </span>
</template>
