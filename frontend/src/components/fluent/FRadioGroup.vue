<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  value?: string | number | null
  options: Array<{ label: string; value: string | number; disabled?: boolean }>
  disabled?: boolean
  size?: string
  orientation?: 'horizontal' | 'vertical'
}>(), {
  value: null,
  disabled: false,
  orientation: 'horizontal',
})

const emit = defineEmits<{
  (e: 'update:value', value: any): void
}>()

let radioSeq = 0
const uid = `f-radio-${++radioSeq}-${Math.random().toString(36).slice(2, 7)}`

const normalizedValue = computed(() => {
  if (props.value === null || props.value === undefined) return ''
  return String(props.value)
})

function isChecked(value: string | number) {
  return normalizedValue.value === String(value)
}

function select(option: { value: string | number; disabled?: boolean }) {
  if (props.disabled || option.disabled) return
  if (String(props.value) === String(option.value)) return
  emit('update:value', option.value)
}

function onGroupChange(e: Event) {
  const target = e.target as any
  const group = e.currentTarget as any
  const raw = target?.value ?? group?.value
  if (raw === null || raw === undefined) return
  const opt = props.options.find(o => String(o.value) === String(raw))
  if (opt) select(opt)
}
</script>

<template>
  <fluent-radio-group
    class="f-radio-group"
    :class="{ 'f-radio-group-vertical': orientation === 'vertical' }"
    :value.prop="normalizedValue"
    :disabled="disabled ? true : undefined"
    :orientation="orientation"
    @change="onGroupChange"
  >
    <fluent-field
      v-for="(opt, idx) in options"
      :key="String(opt.value)"
      class="f-radio-item"
      label-position="after"
    >
      <label
        slot="label"
        :for="`${uid}-${idx}`"
        class="f-radio-label"
        @click.prevent="select(opt)"
      >{{ opt.label }}</label>
      <fluent-radio
        slot="input"
        :id="`${uid}-${idx}`"
        :value="String(opt.value)"
        :checked.prop="isChecked(opt.value)"
        :disabled="(disabled || opt.disabled) ? true : undefined"
      />
    </fluent-field>
  </fluent-radio-group>
</template>

<style scoped>
.f-radio-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}
.f-radio-group-vertical {
  flex-direction: column;
  align-items: flex-start;
}
.f-radio-label {
  cursor: pointer;
}
</style>
