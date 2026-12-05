<script setup lang="ts">
import { computed } from 'vue'
import { getSurfaceHost, type SurfaceId } from '../SurfaceHosts'

const props = defineProps<{ surface: SurfaceId }>()

const target = computed(() => getSurfaceHost(props.surface))
</script>

<template>
  <!-- The fallback keeps the surface mounted when the active layout has no
       host for it. Teleport moves the same instance when a host appears. -->
  <div class="hidden" aria-hidden="true">
    <Teleport :to="target" :disabled="!target">
      <slot />
    </Teleport>
  </div>
</template>
