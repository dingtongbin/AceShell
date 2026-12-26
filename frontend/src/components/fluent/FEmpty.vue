<script setup lang="ts">
defineProps<{
  description?: string
  size?: string
}>()
</script>

<template>
  <div class="f-empty">
    <svg class="f-empty-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <path d="M3 7.5 5.5 4h13L21 7.5V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5Z" />
      <path d="M3 7.5h6l1.5 2.5h3L15 7.5h6" />
    </svg>
    <fluent-text v-if="description" class="f-empty-text" size="200">{{ description }}</fluent-text>
  </div>
</template>

<style scoped>
.f-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 16px;
  color: var(--colorNeutralForeground3, var(--icon-color));
  text-align: center;
}
.f-empty-icon {
  opacity: 0.55;
}
.f-empty-text {
  color: var(--colorNeutralForeground3, var(--icon-color));
}
</style>
