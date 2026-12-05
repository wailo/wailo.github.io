<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { registerSurfaceHost, unregisterSurfaceHost, type SurfaceId } from '../SurfaceHosts'

const props = defineProps<{ surface: SurfaceId }>()

const host = ref<HTMLElement | null>(null)

onMounted(() => {
  if (host.value) registerSurfaceHost(props.surface, host.value)
})

onBeforeUnmount(() => {
  unregisterSurfaceHost(props.surface, host.value)
})
</script>

<template>
  <div ref="host" class="h-full w-full"></div>
</template>
