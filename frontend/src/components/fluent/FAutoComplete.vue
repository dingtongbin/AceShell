<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  value?: string
  options: Array<{ label: string; value: string }>
  disabled?: boolean
  size?: string
  placeholder?: string
}>(), {
  value: '',
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: string): void
}>()

const open = ref(false)

const filtered = computed(() => {
  const q = (props.value || '').toLowerCase()
  if (!q) return props.options
  return props.options.filter(o =>
    o.value.toLowerCase().includes(q) || o.label.toLowerCase().includes(q))
})

function onInput(e: Event) {
  const raw = (e.target as any)?.value
  emit('update:value', raw === null || raw === undefined ? '' : String(raw))
  open.value = true
}

function onFocus() {
  open.value = true
}

function onBlur() {
  window.setTimeout(() => { open.value = false }, 120)
}

function choose(value: string) {
  emit('update:value', value)
  open.value = false
}
</script>

<template>
  <span class="f-autocomplete">
    <fluent-text-input
      class="f-autocomplete-input"
      :value.prop="value"
      :placeholder="placeholder"
      :disabled="disabled ? true : undefined"
      :control-size="size === 'small' || size === 'tiny' ? 'small' : undefined"
      @input="onInput"
      @focusin="onFocus"
      @focusout="onBlur"
    />
    <fluent-menu-list v-if="open && !disabled && filtered.length > 0" class="f-autocomplete-list">
      <fluent-menu-item
        v-for="opt in filtered"
        :key="opt.value"
        @change="choose(opt.value)"
      >{{ opt.label }}</fluent-menu-item>
    </fluent-menu-list>
  </span>
</template>

<style scoped>
.f-autocomplete {
  display: inline-flex;
  position: relative;
  width: 100%;
}
.f-autocomplete-input {
  width: 100%;
}
.f-autocomplete-list {
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  right: 0;
  z-index: 1000;
  width: 100%;
  max-inline-size: none;
  max-height: 220px;
  overflow-y: auto;
}
</style>
