<script setup lang="ts">
const props = withDefaults(defineProps<{
  value?: boolean
  disabled?: boolean
  loading?: boolean
  size?: string
}>(), {
  value: false,
  disabled: false,
  loading: false,
})

const emit = defineEmits<{
  (e: 'update:value', value: boolean): void
}>()

function onChange(e: Event) {
  const checked = !!(e.target as any)?.checked
  emit('update:value', checked)
}
</script>

<template>
  <span class="f-switch-wrap">
    <fluent-switch
      :checked.prop="value"
      :disabled="(disabled || loading) ? true : undefined"
      @change="onChange"
    />
    <fluent-spinner v-if="loading" size="extra-small" />
  </span>
</template>

<style scoped>
.f-switch-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
