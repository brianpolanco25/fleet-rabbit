<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SideNav from '../components/SideNav.vue'
import Button from '../components/Button.vue'
import Icon from '../components/Icon.vue'
import { MODULES } from '../router'
import { useAuth } from '../stores/auth'
import { DEMO_NOTICE, isDemo } from '../api'
import { toggleTheme } from '../theme'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const theme = ref(document.documentElement.dataset.theme)
const themeLabel = computed(() => (theme.value === 'dark' ? 'Tema claro' : 'Tema oscuro'))

const go = (id: string) => router.push(MODULES.find((m) => m.id === id)!.href!)
async function exit() {
  await auth.logout()
  router.push('/login')
}
</script>

<template>
  <div class="app-shell">
    <SideNav :items="MODULES" :active-id="route.params.module as string" :on-select="go">
      <template #footer>
        <div class="app-foot">
          <span class="fl-data">{{ auth.session?.user.email }}</span>
          <Button variant="ghost" size="sm" @click="theme = toggleTheme()">{{ themeLabel }}</Button>
          <Button variant="ghost" size="sm" icon="close" @click="exit">Cerrar sesión</Button>
        </div>
      </template>
    </SideNav>
    <main class="app-main">
      <p v-if="isDemo()" class="app-demo">
        <Icon name="alert" :size="16" />{{ DEMO_NOTICE }}
      </p>
      <RouterView />
    </main>
  </div>
</template>
