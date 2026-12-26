<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  type?: string
  size?: string
  disabled?: boolean
  loading?: boolean
  ghost?: boolean
  text?: boolean
  quaternary?: boolean
  secondary?: boolean
  tertiary?: boolean
  circle?: boolean
  round?: boolean
  block?: boolean
  iconOnly?: boolean
}>()

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

function handleClick(e: MouseEvent) {
  if (props.disabled || props.loading) {
    e.stopImmediatePropagation()
    e.preventDefault()
    return
  }
  emit('click', e)
}

const appearance = computed(() => {
  if (props.type === 'primary' || props.type === 'error' || props.type === 'danger') {
    return 'primary'
  }
  if (props.text || props.quaternary || props.tertiary) return 'subtle'
  if (props.secondary || props.ghost) return 'outline'
  return 'outline'
})

const fluentSize = computed(() => {
  if (props.size === 'tiny' || props.size === 'small') return 'small'
  if (props.size === 'large') return 'large'
  return 'medium'
})

const shape = computed(() => {
  if (props.circle) return 'circular'
  if (props.round) return 'rounded'
  return undefined
})

const btnClass = computed(() => ({
  'f-button': true,
  'f-btn-primary-ghost': props.ghost && (props.type === 'primary' || props.type === 'error' || props.type === 'danger'),
  'f-btn-danger': props.type === 'error' || props.type === 'danger',
  'f-btn-danger-ghost': props.ghost && (props.type === 'error' || props.type === 'danger'),
  'f-btn-block': props.block,
}))
</script>

<template>
  <fluent-button
    v-bind="$attrs"
    :class="btnClass"
    :appearance="appearance"
    :size="fluentSize"
    :shape="shape"
    :disabled="(disabled || loading) ? true : undefined"
    :icon-only="circle || iconOnly ? true : undefined"
    @click="handleClick"
  >
    <span v-if="loading || $slots.icon" slot="start" class="f-btn-start">
      <fluent-spinner v-if="loading" size="extra-small" />
      <slot name="icon" />
    </span>
    <slot />
  </fluent-button>
</template>

<style scoped>
.f-btn-start {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
