<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FModal from './fluent/FModal.vue'
import FButton from './fluent/FButton.vue'
import FInput from './fluent/FInput.vue'
import FRadioGroup from './fluent/FRadioGroup.vue'

const { t } = useI18n()

const props = defineProps<{
  show: boolean
  host: string
  fingerprint: string
  status: 'not_found' | 'mismatch'
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
  (e: 'confirm', saveType: 'once' | 'permanent'): void
  (e: 'skip'): void
  (e: 'cancel'): void
}>()

const saveType = ref<'once' | 'permanent'>('once')
const saveOptions = [
  { label: t('common.permanentSave'), value: 'permanent' },
  { label: t('common.onlyOnce'), value: 'once' },
]

function handleConfirm() {
  emit('confirm', saveType.value)
  emit('update:show', false)
}

function handleSkip() {
  emit('skip')
  emit('update:show', false)
}

function handleCancel() {
  emit('cancel')
  emit('update:show', false)
}
</script>

<template>
  <FModal :show="show" :title="t('fingerprintDialog.title')" width="500px" :closable="false" :mask-closable="false" @update:show="emit('update:show', $event)">
    <div v-if="status === 'not_found'" style="margin-bottom: 16px;">
      <p style="margin-bottom: 12px;">{{ t('fingerprintDialog.firstConnect', { host }) }}</p>
      <FInput type="textarea" :value="fingerprint" readonly :rows="3" style="min-height: 84px; font-family: Consolas, monospace; font-size: 12px;" />
      <div style="margin-top: 12px;">
        <FRadioGroup v-model:value="saveType" :options="saveOptions" size="small" />
      </div>
    </div>
    <div v-else-if="status === 'mismatch'" style="margin-bottom: 16px;">
      <p style="color: var(--danger-color); margin-bottom: 12px;">{{ t('fingerprintDialog.mismatchWarn') }}</p>
      <p style="margin-bottom: 8px;">{{ t('fingerprintDialog.serverFingerprint', { host }) }}</p>
      <FInput type="textarea" :value="fingerprint" readonly :rows="3" style="min-height: 84px; font-family: Consolas, monospace; font-size: 12px;" />
    </div>
    <template #action>
      <FButton v-if="status === 'not_found'" type="primary" @click="handleCancel">{{ t('common.cancel') }}</FButton>
      <FButton v-if="status === 'mismatch'" type="primary" @click="handleCancel">{{ t('common.cancel') }}</FButton>
      <FButton v-if="status === 'mismatch'" @click="handleSkip">{{ t('common.skip') }}</FButton>
      <FButton v-if="status === 'not_found'" @click="handleConfirm">{{ t('common.ok') }}</FButton>
    </template>
  </FModal>
</template>
