<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import FIcon from './FIcon.vue'
import type { FMenuItem } from './types'

const props = defineProps<{
  show: boolean
  x: number
  y: number
  options: FMenuItem[]
}>()

const emit = defineEmits<{
  (e: 'select', key: string): void
  (e: 'update:show', value: boolean): void
  (e: 'close'): void
}>()

function close() {
  if (!props.show) return
  emit('update:show', false)
  emit('close')
}

function choose(key: string) {
  emit('select', key)
  close()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.show) close()
}

watch(() => props.show, (v) => {
  if (v) {
    window.addEventListener('keydown', onKeydown)
  } else {
    window.removeEventListener('keydown', onKeydown)
  }
})

onMounted(() => {
  if (props.show) window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <teleport to="body">
    <template v-if="show">
      <div class="f-context-backdrop" @click="close" @contextmenu.prevent="close" />
      <fluent-menu-list
        class="f-context-menu"
        :style="{ left: x + 'px', top: y + 'px' }"
        @click.stop
      >
        <template v-for="opt in options" :key="opt.key">
          <fluent-divider v-if="opt.type === 'divider'" orientation="horizontal" role="separator" />
          <fluent-menu-item
            v-else
            :disabled="opt.disabled ? true : undefined"
            :checked="opt.checked ? true : undefined"
            @change="choose(opt.key)"
          >
            <FIcon v-if="opt.icon" slot="start" :size="14" :component="opt.icon" />
            <span>{{ opt.label }}</span>
          </fluent-menu-item>
        </template>
      </fluent-menu-list>
    </template>
  </teleport>
</template>

<style scoped>
.f-context-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000001;
  background: transparent;
}
.f-context-menu {
  position: fixed;
  z-index: 1000002;
  min-inline-size: 180px;
  max-inline-size: 340px;
  max-height: 70vh;
  overflow-y: auto;
  box-shadow: var(--shadow16);
}
</style>
