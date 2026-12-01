<script setup lang="ts">
export type AppIconAnim = 'none' | 'draw' | 'pulse' | 'spin' | 'pop' | 'bob'

withDefaults(defineProps<{ name?: string; size?: number; anim?: AppIconAnim }>(), {
  name: 'spark',
  size: 20,
  anim: 'none',
})
const paths: Record<string, string> = {
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  chat: 'M21 11a8 8 0 0 1-8 8H7l-4 3V5a2 2 0 0 1 2-2h8a8 8 0 0 1 8 8Z M7 8h9 M7 12h6',
  discover: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M16 8l-3 5-5 3 3-5Z',
  resumes: 'M14 2H5v20h14V7Z M14 2v6h5 M8 12h8 M8 16h6',
  jobs: 'M3 7h18v14H3z M8 7V3h8v4 M3 12c6 3 12 3 18 0 M12 11v4',
  board: 'M3 3h18v18H3z M9 3v18 M15 3v18 M5 7h2 M11 11h2 M17 7h2',
  interviews:
    'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3 M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M8 22h8',
  career: 'M3 21h18 M5 17v-4 M12 17V8 M19 17V3 M3 9l6-4 5 1 7-5',
  kb: 'M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-2-7-1-10 1Zm0 0v16',
  settings:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  bell: 'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5Z M10 21h4',
  arrow: 'M4 12h16 M14 6l6 6-6 6',
  plus: 'M12 4v16 M4 12h16',
  search: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6',
  check: 'M4 12l5 5L20 6',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  spark: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
  send: 'M12 19V5 M6 11l6-6 6 6',
  stop: 'M7 7h10v10H7z',
  history: 'M3 12a9 9 0 1 0 3-6.7 M3 4v4h4 M12 7v5l3 2',
  panel: 'M3 4h18v16H3z M15 4v16',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  'eye-off':
    'M3 3l18 18 M10.6 10.6a3 3 0 0 0 4.2 4.2 M6 6.3C3.9 7.9 2 12 2 12s3.5 7 10 7c1.9 0 3.5-.5 4.9-1.3 M17.9 17.2C20.4 15.6 22 12 22 12s-3.5-7-10-7c-1.1 0-2.1.1-3 .4',
  shield: 'M12 2l8 3.5V11c0 5.2-3.4 8.8-8 10.5C7.4 19.8 4 16.2 4 11V5.5Z M9 11.5l2.2 2.2 4-4.4',
  headset:
    'M4 13v-1a8 8 0 0 1 16 0v1 M4 13h1.5A1.5 1.5 0 0 1 7 14.5v3A1.5 1.5 0 0 1 5.5 19H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z M20 13h-1.5A1.5 1.5 0 0 0 17 14.5v3A1.5 1.5 0 0 0 18.5 19H20a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1Z M12 22h3a2 2 0 0 0 2-2',
  'trending-up': 'M3 17l6-6 4 4 8-9 M15 6h6v6',
  zap: 'M13 2 4 14h6l-1 8 9-12h-6l1-8Z',
  cloud: 'M17.5 19H7a5 5 0 0 1-.5-9.98 6.5 6.5 0 0 1 12.6-1.52A4.5 4.5 0 0 1 17.5 19Z',
  laptop: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10H4V6Z M2 19h20',
  lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 16v-4 M12 8h.01',
  'chevron-down': 'M6 9l6 6 6-6',
  upload: 'M12 15V4 M7 9l5-5 5 5 M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z M14 2v6h6',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 7v5l3 2',
  target:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
  sliders: 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6',
  alert: 'M12 3L2 20h20Z M12 10v4 M12 17h.01',
  'check-circle': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M8.5 12.5l2.5 2.5 4.5-5',
  refresh: 'M21 12a9 9 0 1 1-2.64-6.36 M21 4v5h-5',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.6-2.4 2.1-2.4 3.3 M12 17h.01',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5Z M4 18.5A2.5 2.5 0 0 1 6.5 16H20',
  database:
    'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3Z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  cpu: 'M7 7h10v10H7z M10 10h4v4h-4z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
  lightbulb:
    'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.2 1.3 1.3 2.1h4.4c.1-.8.6-1.6 1.3-2.1A6 6 0 0 0 12 3Z',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z M5 11a7 7 0 0 0 14 0 M12 18v3 M8 21h8',
  camera:
    'M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  link: 'M10 13a4.5 4.5 0 0 0 6.4.4l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4L11 6 M14 11a4.5 4.5 0 0 0-6.4-.4l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4L13 18',
  trash: 'M4 6h16 M9 6V4h6v2 M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14 M10 11v6 M14 11v6',
  download: 'M12 4v11 M7 10l5 5 5-5 M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
  layers: 'M12 3 3 8l9 5 9-5-9-5Z M3 12.5l9 5 9-5 M3 17l9 5 9-5',
  sparkles:
    'm12 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z M19 15l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5L15.5 18.5l2.5-1 1-2.5Z',
}
</script>
<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="app-icon"
    :class="anim !== 'none' ? `app-icon-${anim}` : undefined"
  >
    <path :d="paths[name] || paths.spark" :pathLength="anim === 'draw' ? 100 : undefined" />
  </svg>
</template>
