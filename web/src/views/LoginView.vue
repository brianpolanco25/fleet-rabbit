<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TextField from '../components/TextField.vue'
import Button from '../components/Button.vue'
import Icon from '../components/Icon.vue'
import { useAuth } from '../stores/auth'
import { DEMO_NOTICE, isDemo } from '../api'

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const emailError = ref('')
const passwordError = ref('')
const apiError = ref('')
const busy = ref(false)

async function submit() {
  emailError.value = email.value.trim() ? '' : 'Escribe tu correo.'
  passwordError.value = password.value ? '' : 'Escribe tu contraseña.'
  apiError.value = ''
  if (emailError.value || passwordError.value) return
  busy.value = true
  try {
    await auth.login(email.value.trim(), password.value)
    const r = route.query.redirect
    // solo rutas internas: evita open redirect
    await router.push(typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : '/mapa')
  } catch (e) {
    apiError.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="app-login">
    <form class="app-login__panel" novalidate @submit.prevent="submit">
      <div class="app-login__brand"><span class="app-login__mark" aria-hidden="true" />fleet-rabbit</div>
      <h1 class="heading-2 app-login__title">Entra a tu cuenta</h1>
      <p v-if="isDemo()" class="app-demo">
        <Icon name="alert" :size="16" />{{ DEMO_NOTICE }}
      </p>
      <TextField v-model="email" label="Correo" type="email" inputmode="email" autocomplete="username" :error="emailError" />
      <TextField v-model="password" label="Contraseña" type="password" autocomplete="current-password" :error="passwordError" />
      <span v-if="apiError" class="app-login__error" role="alert"><Icon name="alert" :size="16" />{{ apiError }}</span>
      <Button type="submit" class="app-login__submit" :disabled="busy">{{ busy ? 'Entrando…' : 'Entrar' }}</Button>
    </form>
  </div>
</template>
