<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  type?: string
  size?: string
  round?: boolean
  bordered?: boolean
}>(), {
  type: 'default',
  bordered: true,
})

const color = computed(() => {
  switch (props.type) {
    case 'error':
    case 'danger':
      return 'danger'
    case 'warning':
      return 'warning'
    case 'success':
      return 'success'
    case 'info':
      return 'informative'
    case 'primary':
      return 'brand'
    default:
      return 'subtle'
  }
})

const fluentSize = computed(() => {
  if (props.size === 'tiny') return 'extra-small'
  if (props.size === 'small') return 'small'
  if (props.size === 'large') return 'large'
  return 'medium'
})

const appearance = computed(() => (props.bordered === false ? 'tint' : 'outline'))
const shape = computed(() => (props.round ? 'circular' : 'rounded'))
</script>

<template>
  <fluent-badge
    class="f-badge"
    :appearance="appearance"
    :color="color"
    :shape="shape"
    :size="fluentSize"
  >
    <slot />
  </fluent-badge>
</template>
