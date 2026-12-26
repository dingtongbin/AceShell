<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  placement?: string
  trigger?: string
  delay?: number
}>(), {
  placement: 'top',
  delay: 250,
})

let tipSeq = 0
const anchorId = `f-tooltip-${++tipSeq}-${Math.random().toString(36).slice(2, 7)}`

const positioning = computed(() => {
  switch (props.placement) {
    case 'right':
    case 'right-start':
      return 'after'
    case 'left':
    case 'left-start':
      return 'before'
    case 'bottom':
    case 'bottom-start':
      return 'below-start'
    case 'bottom-end':
      return 'below-end'
    case 'top-start':
      return 'above-start'
    case 'top-end':
      return 'above-end'
    default:
      return 'above'
  }
})
</script>

<template>
  <span :id="anchorId" class="f-tooltip-anchor"><slot name="trigger" /></span>
  <fluent-tooltip :anchor="anchorId" :positioning="positioning" :delay="delay">
    <slot />
  </fluent-tooltip>
</template>

<style scoped>
.f-tooltip-anchor {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
</style>
