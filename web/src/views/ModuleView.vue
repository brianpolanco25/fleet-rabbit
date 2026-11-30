<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { MODULES } from '../router'

const route = useRoute()
const title = computed(() => MODULES.find((m) => m.id === route.params.module)?.label)
</script>

<template>
  <h1 class="heading-1 app-module-title">{{ title }}</h1>
  <p class="body fl-muted">Esta sección todavía no está lista.</p>
</template>
