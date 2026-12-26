<script setup lang="ts">
const props = withDefaults(defineProps<{
  checked?: boolean
  indeterminate?: boolean
  disabled?: boolean
}>(), {
  checked: false,
  indeterminate: false,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:checked', value: boolean): void
}>()

let cbSeq = 0
const seq = ++cbSeq
const id = `f-checkbox-${Math.random().toString(36).slice(2, 8)}-${seq}`

function onChange(e: Event) {
  const checked = !!(e.target as any)?.checked
  emit('update:checked', checked)
}

function toggleFromLabel() {
  if (props.disabled) return
  emit('update:checked', !props.checked)
}
</script>

<template>
  <fluent-field v-if="$slots.default" class="f-checkbox-field" label-position="after">
    <label slot="label" :for="id" class="f-checkbox-label" @click.prevent="toggleFromLabel"><slot /></label>
    <fluent-checkbox
      slot="input"
      :id="id"
      class="f-checkbox"
      :checked.prop="checked"
      :indeterminate.prop="indeterminate"
      :disabled="disabled ? true : undefined"
      @change="onChange"
    />
  </fluent-field>
  <fluent-checkbox
    v-else
    class="f-checkbox"
    :checked.prop="checked"
    :indeterminate.prop="indeterminate"
    :disabled="disabled ? true : undefined"
    @change="onChange"
  />
</template>

<style scoped>
.f-checkbox-field {
  min-width: 0;
}
.f-checkbox-label {
  cursor: pointer;
}
</style>
