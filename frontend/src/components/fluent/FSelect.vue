<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { CloseOutline } from '@vicons/ionicons5'
import FIcon from './FIcon.vue'
import type { FSelectOption } from './types'

const props = withDefaults(defineProps<{
  value?: string | number | null
  options: FSelectOption[]
  placeholder?: string
  disabled?: boolean
  size?: string
  clearable?: boolean
  filterable?: boolean
  loading?: boolean
  allowCreate?: boolean
}>(), {
  value: null,
  disabled: false,
  clearable: false,
  filterable: false,
  loading: false,
  allowCreate: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: any): void
  (e: 'change', value: any): void
  (e: 'focus', event: Event): void
}>()

const dd = ref<any>(null)

const normalizedValue = computed(() => {
  if (props.value === null || props.value === undefined) return ''
  return String(props.value)
})

const hasValue = computed(() => props.options.some(o => String(o.value) === normalizedValue.value))

const fluentSize = computed(() => {
  if (props.size === 'tiny' || props.size === 'small') return 'small'
  if (props.size === 'large') return 'large'
  return undefined
})

function isSelected(option: FSelectOption) {
  return props.value !== null && props.value !== undefined && String(option.value) === String(props.value)
}

function syncControl() {
  const el = dd.value
  if (!el) return
  // value 赋值会走 listbox.selectOption，必须等 listbox 完成插槽分配；
  // 否则在初次挂载阶段会抛 selectOption of undefined。
  if (!el.listbox) return
  const target = normalizedValue.value
  try {
    if (el.value !== target) el.value = target
  } catch {
    // 组件尚未完成升级时忽略，后续 watch 会再次同步
  }
}

watch([normalizedValue, () => props.options], async () => {
  await nextTick()
  if (dd.value && !dd.value.listbox) await nextTick()
  syncControl()
}, { immediate: true })

function resolveValue(raw: unknown): string | number | null {
  if (raw === null || raw === undefined || raw === '') return null
  const opt = props.options.find(o => String(o.value) === String(raw))
  return opt ? opt.value : String(raw)
}

function onChange(e: Event) {
  const raw = (e.target as any)?.value
  const val = resolveValue(raw)
  emit('update:value', val)
  emit('change', val)
  void syncControl()
}

function clear() {
  emit('update:value', null)
  emit('change', null)
  void syncControl()
}

function onFocus(e: Event) {
  emit('focus', e)
}
</script>

<template>
  <span class="f-select" :class="{ 'f-select-disabled': disabled }" @focusin="onFocus">
    <fluent-dropdown
      ref="dd"
      class="f-select-control"
      :placeholder="placeholder"
      :disabled="disabled ? true : undefined"
      :size="fluentSize"
      @change="onChange"
    >
      <fluent-listbox>
        <fluent-option
          v-for="opt in options"
          :key="String(opt.value)"
          :value="String(opt.value)"
          :selected.prop="isSelected(opt)"
          :disabled="opt.disabled ? true : undefined"
        >{{ opt.label }}</fluent-option>
      </fluent-listbox>
    </fluent-dropdown>
    <fluent-button
      v-if="clearable && hasValue && !disabled"
      class="f-select-clear"
      appearance="transparent"
      size="small"
      icon-only
      @click.stop="clear"
    >
      <FIcon :size="12" :component="CloseOutline" />
    </fluent-button>
  </span>
</template>

<style scoped>
.f-select {
  display: inline-flex;
  align-items: center;
  position: relative;
  width: 100%;
  min-width: 0;
}
.f-select-control {
  width: 100%;
}
.f-select-clear {
  position: absolute;
  right: 24px;
  z-index: 2;
}
</style>
