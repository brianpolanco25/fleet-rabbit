<script setup lang="ts">
import Icon from './Icon.vue'
import type { SideNavItem } from './types'

const { items, activeId, collapsed, productName = 'fleet-rabbit', onSelect } = defineProps<{
  items: SideNavItem[]; activeId?: string; collapsed?: boolean; productName?: string
  onSelect?: (id: string) => void
}>()

function click(e: MouseEvent, id: string) {
  if (!onSelect) return
  e.preventDefault()
  onSelect(id)
}
</script>

<template>
  <nav :class="['fl-nav', collapsed && 'is-collapsed']" aria-label="Navegación principal">
    <div class="fl-nav__brand">
      <span class="fl-nav__mark" aria-hidden="true" />
      <span v-if="!collapsed">{{ productName }}</span>
    </div>
    <ul class="fl-nav__list">
      <li v-for="it in items" :key="it.id">
        <a
          :href="it.href ?? '#'" :class="['fl-nav__item', it.id === activeId && 'is-active']"
          :aria-current="it.id === activeId ? 'page' : undefined" :title="collapsed ? it.label : undefined"
          @click="click($event, it.id)"
        >
          <Icon :name="it.icon" :size="20" />
          <span v-if="!collapsed" class="fl-nav__label">{{ it.label }}</span>
          <span
            v-if="it.count" :class="['fl-nav__count', it.countTone === 'alert' && 'is-alert']"
            :aria-label="it.count + (it.countTone === 'alert' ? ' alertas' : '')"
          >{{ it.count }}</span>
        </a>
      </li>
    </ul>
    <div v-if="$slots.footer" class="fl-nav__foot"><slot name="footer" /></div>
  </nav>
</template>
