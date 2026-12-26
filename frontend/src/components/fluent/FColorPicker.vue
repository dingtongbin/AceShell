<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  value?: string
  disabled?: boolean
  showAlpha?: boolean
  modes?: string[]
  size?: string
  onComplete?: (value: string) => void
}>(), {
  value: '#000000',
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: string): void
}>()

const safeColor = computed(() => {
  const v = (props.value || '').trim()
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    return '#' + v.slice(1).split('').map(c => c + c).join('')
  }
  return '#000000'
})

function onInput(e: Event) {
  const v = String((e.target as HTMLInputElement).value || '')
  emit('update:value', v)
}

function onChange(e: Event) {
  const v = String((e.target as HTMLInputElement).value || '')
  emit('update:value', v)
  props.onComplete?.(v)
}
</script>

<template>
  <span class="f-color-picker" :class="{ 'f-color-disabled': disabled }">
    <input
      class="f-color-native"
      type="color"
      :value="safeColor"
      :disabled="disabled"
      @input="onInput"
      @change="onChange"
    />
    <span class="f-color-hex">{{ value }}</span>
  </span>
</template>

<style scoped>
.f-color-picker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 6px;
  border: 1px solid var(--colorNeutralStroke1, var(--border-color));
  border-radius: var(--borderRadiusMedium, 4px);
  background: var(--colorNeutralBackground1, var(--card-bg));
  color: var(--colorNeutralForeground1, var(--text-color));
  font-family: var(--fontFamilyBase, inherit);
  font-size: 11px;
  box-sizing: border-box;
  overflow: hidden;
}
.f-color-disabled {
  opacity: 0.45;
  pointer-events: none;
}
.f-color-native {
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: none;
  cursor: pointer;
  flex-shrink: 0;
  appearance: none;
  overflow: hidden;
}
.f-color-native::-webkit-color-swatch-wrapper {
  padding: 0;
}
.f-color-native::-webkit-color-swatch {
  border: 1px solid rgba(0, 0, 0, 0.2);
  border-radius: 50%;
}
.f-color-hex {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-transform: uppercase;
}
</style>
