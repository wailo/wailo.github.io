<template>
  <!-- Inline icon set: hand-drawn stroke paths, colored via currentColor -->
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-if="name === 'moon'" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    <template v-else-if="name === 'fullscreen'">
      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
      <path d="M16 3h3a2 2 0 0 1 2 2v3" />
      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
      <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
    </template>
    <template v-else-if="name === 'globe'">
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4.5" ry="9" />
      <path d="M3 12h18" />
    </template>
    <template v-else-if="name === 'map'">
      <g transform="translate(12 12) scale(0.94) translate(-12 -12)" stroke-width="2.13">
        <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2" />
        <line x1="8" y1="2" x2="8" y2="18" />
        <line x1="16" y1="6" x2="16" y2="22" />
      </g>
    </template>
    <template v-else-if="name === 'airport'">
      <!-- Runway in perspective with a dashed centreline. -->
      <path d="M9 3h6l4 18H5L9 3z" />
      <path d="M12 6v2" />
      <path d="M12 10v2" />
      <path d="M12 14v2.5" />
    </template>
    <template v-else-if="name === 'activity'">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </template>
    <template v-else-if="name === 'volume'">
      <path d="M13.5 4.5 8 9H3.5v6H8l5.5 4.5v-15Z" />
      <path d="M17 9a4.2 4.2 0 0 1 0 6" />
      <path d="M19.5 6.5a8 8 0 0 1 0 11" />
    </template>
    <template v-else-if="name === 'volume-off'">
      <path d="M13.5 4.5 8 9H3.5v6H8l5.5 4.5v-15Z" />
      <path d="m17 9 5 5" />
      <path d="m22 9-5 5" />
    </template>
    <template v-else-if="name === 'sun'">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </template>
    <template v-else-if="name === 'power'">
      <path d="M12 2v10" />
      <path d="M18.36 6.64a9 9 0 1 1-12.72 0" />
    </template>
    <template v-else-if="name === 'pfd'">
      <!-- Primary flight display: pitch strips around a full horizon line. -->
      <rect x="2.25" y="2.25" width="19.5" height="19.5" rx="2.25" />
      <line x1="9.75" y1="6.75" x2="14.25" y2="6.75" />
      <line x1="8.25" y1="9.75" x2="15.75" y2="9.75" />
      <line x1="2.25" y1="12.75" x2="21.75" y2="12.75" />
      <line x1="8.25" y1="15.75" x2="15.75" y2="15.75" />
      <line x1="9.75" y1="18.75" x2="14.25" y2="18.75" />
    </template>
    <template v-else-if="name === 'six-instruments'">
      <!-- Six-pack panel: airspeed, attitude, altimeter over turn, heading, VSI. -->
      <rect x="2.25" y="2.25" width="19.5" height="19.5" rx="2.25" />
      <circle cx="6.375" cy="8.25" r="1.875" />
      <circle cx="12" cy="8.25" r="1.875" />
      <circle cx="17.625" cy="8.25" r="1.875" />
      <circle cx="6.375" cy="15.75" r="1.875" />
      <circle cx="12" cy="15.75" r="1.875" />
      <circle cx="17.625" cy="15.75" r="1.875" />
    </template>
    <template v-else-if="name === 'compass'">
      <!-- Navigation flight display: compass rose with a heading needle. -->
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5.5-5.5 2 2-5.5 5.5-2z" />
    </template>
    <template v-else-if="name === 'rows'">
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h10" />
    </template>
    <template v-else-if="name === 'chart'">
      <path d="M3 3v18h18" />
      <path d="M7.5 14.5l3-4.5 3 2.5 5.5-7" />
    </template>
    <template v-else-if="name === 'trash'">
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </template>
    <template v-else-if="name === 'reset'">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </template>
  </svg>
</template>

<script setup lang="ts">
/**
 * Available names: 'moon' | 'sun' | 'fullscreen' | 'globe' | 'map' | 'airport' | 'activity'
 *                 | 'volume' | 'volume-off' | 'power' | 'pfd' | 'six-instruments' | 'compass'
 *                 | 'rows' | 'chart' | 'trash' | 'reset'
 */
defineProps({
  name: {
    type: String,
    required: true,
  },
})
</script>
