<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  component?: any
  size?: number | string
}>()

const iconStyle = computed(() => {
  if (props.size === undefined || props.size === null || props.size === '') return undefined
  const fontSize = typeof props.size === 'number' ? `${props.size}px` : props.size
  return { fontSize }
})
</script>

<template>
  <span class="f-icon" :style="iconStyle">
    <component :is="component" v-if="component" />
    <slot v-else />
  </span>
</template>

<style scoped>
.f-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  flex-shrink: 0;
}
.f-icon :deep(svg) {
  width: 1em;
  height: 1em;
  fill: currentColor;
}
</style>
