<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(defineProps<{
  width?: number | string
  placement?: string
  positiveText?: string
  negativeText?: string
  showIcon?: boolean
}>(), {
  width: 260,
})

const emit = defineEmits<{
  (e: 'positive-click'): void
  (e: 'negative-click'): void
}>()

const { t } = useI18n()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

function onDocClick(e: MouseEvent) {
  if (root.value && !root.value.contains(e.target as Node)) open.value = false
}

watch(open, (v) => {
  if (v) {
    nextTick(() => document.addEventListener('click', onDocClick, true))
  } else {
    document.removeEventListener('click', onDocClick, true)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick, true)
})

function toggle() {
  open.value = !open.value
}

function cancel() {
  open.value = false
  emit('negative-click')
}

function confirm() {
  open.value = false
  emit('positive-click')
}
</script>

<template>
  <span ref="root" class="f-popconfirm">
    <span class="f-popconfirm-trigger" @click="toggle"><slot name="trigger" /></span>
    <div
      v-if="open"
      class="f-popconfirm-panel"
      :class="'f-popconfirm-' + (placement || 'bottom')"
      :style="{ width: typeof width === 'number' ? width + 'px' : width }"
      @click.stop
    >
      <div class="f-popconfirm-msg"><slot /></div>
      <div class="f-popconfirm-actions">
        <fluent-button size="small" @click="cancel">{{ negativeText || t('common.cancel') }}</fluent-button>
        <fluent-button size="small" appearance="primary" @click="confirm">{{ positiveText || t('common.ok') }}</fluent-button>
      </div>
    </div>
  </span>
</template>

<style scoped>
.f-popconfirm {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.f-popconfirm-trigger {
  display: inline-flex;
  align-items: center;
}
.f-popconfirm-panel {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 1000003;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid var(--colorNeutralStroke1, var(--border-color));
  border-radius: var(--borderRadiusMedium, 4px);
  background: var(--colorNeutralBackground1, var(--panel-bg));
  color: var(--colorNeutralForeground1, var(--text-color));
  box-shadow: var(--shadow16, 0 6px 20px rgba(0, 0, 0, 0.35));
  font-family: var(--fontFamilyBase, inherit);
  font-size: var(--fontSizeBase200, 12px);
  line-height: var(--lineHeightBase200, 1.5);
}
.f-popconfirm-bottom {
  left: auto;
  right: 0;
}
.f-popconfirm-msg {
  word-break: break-word;
}
.f-popconfirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
}
</style>
