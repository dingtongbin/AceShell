<script setup lang="ts">
import { computed, ref } from 'vue'
import { CloseOutline, EyeOffOutline, EyeOutline } from '@vicons/ionicons5'
import FIcon from './FIcon.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  value?: string | number | null
  type?: string
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  size?: string
  clearable?: boolean
  rows?: number
  autosize?: boolean | { minRows?: number; maxRows?: number }
  showPasswordOn?: string
}>(), {
  value: '',
  type: 'text',
  disabled: false,
  readonly: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: string): void
  (e: 'focus', event: Event): void
  (e: 'blur', event: Event): void
}>()

const revealed = ref(false)

const isTextarea = computed(() => props.type === 'textarea')
const displayValue = computed(() => (props.value === null || props.value === undefined ? '' : String(props.value)))
const fluentSize = computed(() => {
  if (props.size === 'tiny' || props.size === 'small') return 'small'
  if (props.size === 'large') return 'large'
  return undefined
})
const inputType = computed(() => {
  if (props.type === 'password') return revealed.value ? 'text' : 'password'
  return props.type || 'text'
})
const showReveal = computed(() => props.type === 'password' && !!props.showPasswordOn)
const hasValue = computed(() => displayValue.value.length > 0)
const rowsCount = computed(() => {
  if (typeof props.rows === 'number') return props.rows
  if (props.autosize && typeof props.autosize === 'object' && props.autosize.minRows) return props.autosize.minRows
  return 3
})
const textareaStyle = computed(() => isTextarea.value ? { '--block-size': `${rowsCount.value * 20 + 24}px` } : undefined)

function readValue(e: Event): string {
  const target = e.target as any
  const val = target?.value
  return val === null || val === undefined ? '' : String(val)
}

function onInput(e: Event) {
  emit('update:value', readValue(e))
}

function clearValue() {
  emit('update:value', '')
}

function toggleReveal() {
  revealed.value = !revealed.value
}

function onFocus(e: Event) {
  emit('focus', e)
}

function onBlur(e: Event) {
  emit('blur', e)
}
</script>

<template>
  <fluent-text-area
    v-if="isTextarea"
    v-bind="$attrs"
    class="f-input f-textarea"
    :style="textareaStyle"
    :value.prop="displayValue"
    :placeholder="placeholder"
    :disabled="disabled ? true : undefined"
    :readonly="readonly ? true : undefined"
    :size="fluentSize"
    @input="onInput"
    @focusin="onFocus"
    @focusout="onBlur"
  />

  <fluent-text-input
    v-else
    v-bind="$attrs"
    class="f-input"
    :type="inputType"
    :value.prop="displayValue"
    :placeholder="placeholder"
    :disabled="disabled ? true : undefined"
    :readonly="readonly ? true : undefined"
    :control-size="fluentSize"
    @input="onInput"
    @focusin="onFocus"
    @focusout="onBlur"
  >
    <span v-if="$slots.prefix" slot="start" class="f-input-prefix"><slot name="prefix" /></span>
    <span v-if="$slots.suffix || (clearable && hasValue && !disabled && !readonly) || showReveal" slot="end" class="f-input-end">
      <slot name="suffix" />
      <fluent-button
        v-if="clearable && hasValue && !disabled && !readonly"
        class="f-input-action"
        appearance="transparent"
        size="small"
        icon-only
        @click.stop="clearValue"
      >
        <FIcon :size="12" :component="CloseOutline" />
      </fluent-button>
      <fluent-button
        v-if="showReveal"
        class="f-input-action"
        appearance="transparent"
        size="small"
        icon-only
        @click.stop="toggleReveal"
      >
        <FIcon :size="14" :component="revealed ? EyeOffOutline : EyeOutline" />
      </fluent-button>
    </span>
  </fluent-text-input>
</template>

<style scoped>
.f-input {
  width: 100%;
}
.f-input-prefix,
.f-input-end {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
</style>
