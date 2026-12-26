<script setup lang="ts">
const props = withDefaults(defineProps<{
  value?: number
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  size?: string
}>(), {
  value: 0,
  min: 0,
  max: 100,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: number): void
}>()

function onChange(e: Event) {
  const raw = (e.target as any)?.value
  const n = Number(raw)
  if (!Number.isFinite(n)) return
  if (n === props.value) return
  emit('update:value', n)
}
</script>

<template>
  <fluent-slider
    :value.prop="String(value)"
    :min="String(min)"
    :max="String(max)"
    :step="step !== undefined ? String(step) : undefined"
    :disabled="disabled ? true : undefined"
    :size="size === 'small' ? 'small' : undefined"
    @change="onChange"
  />
</template>

<style scoped>
fluent-slider {
  min-width: 120px;
}
</style>
