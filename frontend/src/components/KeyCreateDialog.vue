<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { CreateKey } from '../../bindings/changeme/internal/services/globalkeyservice.js'
import { useI18n } from 'vue-i18n'
import { useMessage } from '../composables/useMessage'
import FModal from './fluent/FModal.vue'
import FInput from './fluent/FInput.vue'
import FSelect from './fluent/FSelect.vue'
import FButton from './fluent/FButton.vue'

const { t } = useI18n()

const props = defineProps<{ show: boolean }>()
const emit = defineEmits<{ (e: 'update:show', v: boolean): void; (e: 'created'): void }>()

const message = useMessage()

const keyName = ref('')
const keyType = ref('ed25519')
const passphrase = ref('')
const creating = ref(false)

const typeOptions = computed(() => [
  { label: t('keyCreateDialog.ed25519Recommended'), value: 'ed25519' },
  { label: 'RSA 2048', value: 'rsa2048' },
  { label: 'RSA 4096', value: 'rsa4096' },
])

watch(() => props.show, (v) => {
  if (v) { keyName.value = ''; keyType.value = 'ed25519'; passphrase.value = '' }
})

function validate(): string | null {
  if (!keyName.value.trim()) return t('keyCreateDialog.nameRequired')
  if (passphrase.value && passphrase.value.length < 4) return t('keyCreateDialog.passphraseTooShort')
  return null
}

async function doCreate() {
  const err = validate()
  if (err) { message.error(err); return }
  creating.value = true
  try {
    await CreateKey(keyName.value.trim(), keyType.value, passphrase.value)
    message.success(t('keyCreateDialog.created'))
    emit('created')
  } catch (e: any) {
    message.error(t('keyCreateDialog.createFailed', { err: e.message || e }))
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <FModal :show="show" :title="t('keyCreateDialog.title')" width="440px" :mask-closable="false" @update:show="emit('update:show', $event)">
    <div class="key-form">
      <div class="form-group">
        <label class="form-label">{{ t('keyCreateDialog.keyName') }} <span style="color: var(--danger-color)">*</span></label>
        <FInput v-model:value="keyName" :placeholder="t('keyCreateDialog.keyNamePlaceholder')" />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('keyCreateDialog.keyType') }}</label>
        <FSelect v-model:value="keyType" :options="typeOptions" />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('keyCreateDialog.passphrase') }}</label>
        <FInput v-model:value="passphrase" type="password" show-password-on="click" :placeholder="t('keyCreateDialog.passphrasePlaceholder')" />
        <div class="form-hint">{{ t('keyCreateDialog.passphraseHint') }}</div>
      </div>
    </div>
    <template #action>
      <FButton @click="emit('update:show', false)">{{ t('common.cancel') }}</FButton>
      <FButton type="primary" :loading="creating" @click="doCreate">{{ t('common.create') }}</FButton>
    </template>
  </FModal>
</template>

<style scoped>
.key-form { display: flex; flex-direction: column; gap: 12px; }
.form-group { display: flex; flex-direction: column; gap: 4px; }
.form-label { font-size: 12px; color: var(--text-color-2); }
.form-hint { font-size: 11px; color: var(--text-color-3); line-height: 1.5; }
</style>
