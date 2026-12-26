<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  value?: number | null
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  size?: string
  placeholder?: string
}>(), {
  value: null,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: any): void
}>()

const displayValue = computed(() => (props.value === null || props.value === undefined ? '' : String(props.value)))
const fluentSize = computed(() => {
  if (props.size === 'tiny' || props.size === 'small') return 'small'
  if (props.size === 'large') return 'large'
  return undefined
})

function parseRaw(raw: string): number | null {
  const text = raw.trim()
  if (!text) return null
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}

function onInput(e: Event) {
  const raw = String((e.target as any)?.value ?? '')
  if (raw.trim() === '') {
    emit('update:value', null)
    return
  }
  const n = parseRaw(raw)
  if (n !== null) emit('update:value', n)
}

function onChange(e: Event) {
  const el = e.target as any
  const raw = String(el?.value ?? '')
  let n = parseRaw(raw)
  if (n === null) {
    emit('update:value', null)
    return
  }
  if (props.min !== undefined && n < props.min) n = props.min
  if (props.max !== undefined && n > props.max) n = props.max
  el.value = String(n)
  emit('update:value', n)
}
</script>

<template>
  <fluent-text-input
    v-bind="$attrs"
    class="f-input f-input-number"
    type="number"
    :value.prop="displayValue"
    :placeholder="placeholder"
    :disabled="disabled ? true : undefined"
    :control-size="fluentSize"
    @input="onInput"
    @change="onChange"
  />
</template>

<style scoped>
.f-input-number {
  width: 100%;
}
</style>
