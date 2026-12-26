<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { CloseOutline } from '@vicons/ionicons5'
import FIcon from './FIcon.vue'

const props = withDefaults(defineProps<{
  show: boolean
  title?: string
  width?: string
  closable?: boolean
  maskClosable?: boolean
  bare?: boolean
}>(), {
  closable: true,
  maskClosable: true,
  bare: false,
})

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const dlg = ref<any>(null)
let guardAttached = false

function canHide() {
  return !!dlg.value?.dialog?.open
}

function openDialog() {
  const el = dlg.value
  if (!el) return
  if (el.dialog?.open) return
  el.show?.()
}

function closeDialog() {
  const el = dlg.value
  if (!el) return
  if (canHide()) el.hide?.()
}

function requestClose() {
  emit('update:show', false)
}

function onToggle(e: Event) {
  const detail = (e as any).detail
  const newState = detail?.newState ?? (e as any).newState
  if (newState !== 'closed') return
  if (!props.show) return
  emit('update:show', false)
  nextTick(() => {
    // Parent did not accept the close request (for example ImportDialog opens
    // a nested confirmation first) => keep the dialog visible.
    if (props.show) openDialog()
  })
}

function onHostClickCapture(e: MouseEvent) {
  // 点击遮罩(backdrop)时事件在 shadow 外重定向到 host 自身;
  // mask-closable=false 时在捕获阶段拦截，避免 Fluent Dialog 内部 light-dismiss 关闭。
  if (!props.maskClosable && e.target === dlg.value) {
    e.stopImmediatePropagation()
    e.preventDefault()
  }
}

function attachBackdropGuard() {
  if (guardAttached) return
  const el = dlg.value
  const inner = el?.shadowRoot?.querySelector('dialog') as HTMLDialogElement | null
  if (!inner) return
  guardAttached = true
  // Dialogs with neither close button nor backdrop dismiss require an explicit
  // action button, preventing unresolved auth promises on accidental Escape.
  inner.addEventListener('cancel', (e: Event) => {
    if (props.closable === false && props.maskClosable === false) {
      e.stopImmediatePropagation()
      e.preventDefault()
    }
  }, true)
}

watch(() => props.show, (val) => {
  if (val) {
    nextTick(() => { attachBackdropGuard(); openDialog() })
  } else {
    closeDialog()
  }
})

onMounted(() => {
  nextTick(() => {
    attachBackdropGuard()
    if (props.show) openDialog()
  })
})
</script>

<template>
  <fluent-dialog
    ref="dlg"
    class="f-modal"
    :style="{ '--f-modal-max-width': width || '600px' }"
    @toggle="onToggle"
    @click.capture="onHostClickCapture"
  >
    <fluent-dialog-body v-if="!bare">
      <span v-if="title || $slots.header" slot="title" class="f-modal-title">
        <slot name="header">{{ title }}</slot>
      </span>
      <fluent-button
        v-if="closable"
        slot="close"
        class="f-modal-close"
        appearance="subtle"
        size="small"
        icon-only
        @click.stop="requestClose"
      >
        <FIcon :size="14" :component="CloseOutline" />
      </fluent-button>
      <slot />
      <div v-if="$slots.action || $slots.footer" slot="action" class="f-modal-actions">
        <slot name="action" />
        <slot name="footer" />
      </div>
    </fluent-dialog-body>
    <div v-else class="f-modal-bare">
      <slot />
    </div>
  </fluent-dialog>
</template>

<style scoped>
.f-modal-title {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}
.f-modal-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  width: 100%;
}
.f-modal-bare {
  display: contents;
}
</style>
