<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import FModal from './fluent/FModal.vue'
import FButton from './fluent/FButton.vue'
import FInput from './fluent/FInput.vue'
import FCheckbox from './fluent/FCheckbox.vue'

const { t } = useI18n()

const props = defineProps<{
  show: boolean
  host: string
  username: string
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
  (e: 'submit', data: { username: string; rememberUser: boolean }): void
  (e: 'cancel'): void
}>()

const inputUser = ref('')
const rememberUser = ref(false)

watch(() => props.show, (val) => {
  if (val) {
    inputUser.value = props.username || ''
    rememberUser.value = false
  }
})

function handleSubmit() {
  emit('submit', {
    username: inputUser.value,
    rememberUser: rememberUser.value,
  })
  emit('update:show', false)
}

function handleCancel() {
  emit('cancel')
  emit('update:show', false)
}
</script>

<template>
  <FModal :show="show" :title="t('keyCredentialsDialog.title')" width="420px" :closable="false" :mask-closable="false" @update:show="emit('update:show', $event)">
    <div style="margin-bottom: 12px; font-size: 13px; color: var(--colorNeutralForeground3);">{{ t('keyCredentialsDialog.connectTo', { host }) }}</div>
    <div style="margin-bottom: 8px;">
      <label style="display: block; font-size: 12px; color: var(--colorNeutralForeground3); margin-bottom: 4px;">{{ t('common.username') }}</label>
      <FInput v-model:value="inputUser" :placeholder="t('keyCredentialsDialog.usernamePlaceholder')" size="small" @keyup.enter="handleSubmit" />
    </div>
    <div style="display: flex; gap: 16px; margin-bottom: 8px;">
      <FCheckbox v-model:checked="rememberUser">{{ t('common.rememberUsername') }}</FCheckbox>
    </div>
    <template #action>
      <FButton @click="handleCancel">{{ t('common.cancel') }}</FButton>
      <FButton type="primary" @click="handleSubmit">{{ t('common.connect') }}</FButton>
    </template>
  </FModal>
</template>
