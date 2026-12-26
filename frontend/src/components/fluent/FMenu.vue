<script setup lang="ts">
import FIcon from './FIcon.vue'
import type { FMenuItem } from './types'

defineProps<{
  options: FMenuItem[]
}>()

const emit = defineEmits<{
  (e: 'select', key: string): void
}>()

function onSelect(key: string) {
  emit('select', key)
}
</script>

<template>
  <fluent-menu class="f-menu" @click.stop>
    <span slot="trigger" class="f-menu-trigger"><slot /></span>
    <fluent-menu-list>
      <template v-for="opt in options" :key="opt.key">
        <fluent-divider v-if="opt.type === 'divider'" orientation="horizontal" role="separator" />
        <fluent-menu-item
          v-else
          :disabled="opt.disabled ? true : undefined"
          :checked="opt.checked ? true : undefined"
          @change="onSelect(opt.key)"
        >
          <FIcon v-if="opt.icon" slot="start" :size="14" :component="opt.icon" />
          <span>{{ opt.label }}</span>
        </fluent-menu-item>
      </template>
    </fluent-menu-list>
  </fluent-menu>
</template>

<style scoped>
.f-menu-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
</style>
