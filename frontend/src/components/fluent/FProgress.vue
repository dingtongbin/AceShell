<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  percentage?: number
  color?: string
  height?: number
  showText?: boolean
}>(), {
  percentage: 0,
})

const barStyle = computed(() => {
  const color = props.color || 'var(--primary-color)'
  return {
    '--colorCompoundBrandBackground': color,
    '--colorCompoundBrandBackgroundHover': color,
    '--colorCompoundBrandBackgroundPressed': color,
  }
})
</script>

<template>
  <fluent-progress-bar
    class="f-progress"
    :value="percentage"
    :min="0"
    :max="100"
    thickness="medium"
    :style="barStyle"
  />
</template>

<style scoped>
.f-progress {
  display: block;
  width: 100%;
}
</style>
