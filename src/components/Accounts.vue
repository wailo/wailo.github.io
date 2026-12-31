<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import AccountAccess from './AccountAccess.vue'
import { pb } from '../Pocketbase/pocketbase'
import { ACCOUNTS_ENABLED } from '../Pocketbase/accountAvailability'

const emit = defineEmits<{
  (event: 'onLogin', url: string, authToken: string, name: string): void
  (event: 'onLogout'): void
}>()

const isLoggedIn = ref(pb.authStore.isValid)
const accountName = ref(String(pb.authStore.record?.name || ''))
const settingsOpen = ref(!pb.authStore.isValid)

// The simulator drops a session the server rejects, so the header must follow the
// auth store instead of only the login/logout events handled below.
const unsubscribeAuth = pb.authStore.onChange(() => {
  isLoggedIn.value = pb.authStore.isValid
  accountName.value = String(pb.authStore.record?.name || '')
  if (!isLoggedIn.value) settingsOpen.value = true
})

onUnmounted(unsubscribeAuth)

const handleLogin = (url: string, authToken: string, name: string) => {
  isLoggedIn.value = true
  accountName.value = name
  emit('onLogin', url, authToken, name)
}

const handleLogout = () => {
  isLoggedIn.value = false
  accountName.value = ''
  settingsOpen.value = true
  emit('onLogout')
}
</script>

<template>
  <div class="w-full min-w-0 text-secondary">
    <div class="flex h-6 min-w-0 items-center gap-2 px-2 text-xs">
      <span class="text-mutedText">Account</span>
      <span class="min-w-0 flex-1 truncate text-mutedText">
        {{ isLoggedIn ? accountName || 'ACCOUNT' : 'GUEST MODE' }}
      </span>
      <button
        class="px-1 hover:text-panelActive focus-visible:outline focus-visible:outline-1 focus-visible:outline-panelActive"
        :title="settingsOpen ? 'Close account controls' : 'Open account controls'"
        aria-label="Account settings"
        :aria-expanded="settingsOpen"
        @click="settingsOpen = !settingsOpen"
      >
        {{ settingsOpen ? '×' : '⋯' }}
      </button>
    </div>

    <!-- Keep auth initialization mounted even when account controls are collapsed. -->
    <div v-show="settingsOpen" class="border-b border-simElementBorder/75 p-2">
      <p v-if="!isLoggedIn && ACCOUNTS_ENABLED" class="mb-2 text-xs text-mutedText">
        Sign in or create an account to join a classroom and save progress.
      </p>
      <AccountAccess compact initial-view="choice" @login="handleLogin" @logout="handleLogout" />
    </div>
  </div>
</template>
