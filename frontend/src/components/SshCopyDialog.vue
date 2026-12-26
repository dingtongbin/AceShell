<script setup lang="ts">
import { ref, watch } from 'vue'
import { SshCopyKey } from '../../bindings/changeme/internal/services/globalkeyservice.js'
import { CheckFingerprint } from '../../bindings/changeme/internal/services/sshservice.js'
import { useI18n } from 'vue-i18n'
import { useMessage } from '../composables/useMessage'
import FModal from './fluent/FModal.vue'
import FInput from './fluent/FInput.vue'
import FInputNumber from './fluent/FInputNumber.vue'
import FButton from './fluent/FButton.vue'
import FCheckbox from './fluent/FCheckbox.vue'

const { t } = useI18n()

const props = defineProps<{
  show: boolean
  selectedKey: string
  host: string
  port: number
  user: string
}>()
const emit = defineEmits<{ (e: 'update:show', v: boolean): void; (e: 'done'): void }>()

const message = useMessage()

const keyRef = ref('')
const targetHost = ref('')
const targetPort = ref(22)
const targetUser = ref('')
const targetPassword = ref('')
const copying = ref(false)
// TOFU 两阶段部署: 先探测主机指纹并要求用户勾选核对,再携带指纹 pin 执行部署
const verifiedKey = ref('')
const confirmChecked = ref(false)

watch(() => props.show, (v) => {
  if (v) {
    keyRef.value = props.selectedKey || ''
    targetHost.value = props.host || ''
    targetPort.value = props.port || 22
    targetUser.value = props.user || ''
    targetPassword.value = ''
    verifiedKey.value = ''
    confirmChecked.value = false
  }
})

async function doCopy() {
  if (!keyRef.value) { message.error(t('sshCopyDialog.selectKeyFirst')); return }
  if (!targetHost.value.trim()) { message.error(t('sshCopyDialog.hostRequired')); return }
  if (!targetUser.value.trim()) { message.error(t('sshCopyDialog.usernameRequired')); return }
  if (!targetPassword.value) { message.error(t('sshCopyDialog.passwordRequired')); return }
  // 第一阶段: 探测目标主机指纹
  if (!verifiedKey.value) {
    copying.value = true
    try {
      const info = JSON.parse(await CheckFingerprint(targetHost.value.trim(), targetPort.value, ''))
      if (!info.key) {
        message.error(t('sshCopyDialog.fingerFail'))
        return
      }
      verifiedKey.value = String(info.key)
      confirmChecked.value = false
    } catch (e: any) {
      message.error((e.message || e).toString())
    } finally {
      copying.value = false
    }
    return
  }
  // 第二阶段: 用户必须勾选"已核对指纹"
  if (!confirmChecked.value) { message.warning(t('sshCopyDialog.confirmFirst')); return }
  copying.value = true
  try {
    const result = await SshCopyKey(keyRef.value, targetHost.value.trim(), targetPort.value, targetUser.value.trim(), targetPassword.value, verifiedKey.value)
    message.success(result)
    emit('done')
  } catch (e: any) {
    message.error((e.message || e).toString())
  } finally {
    copying.value = false
  }
}
</script>

<template>
  <FModal :show="show" :title="t('sshCopyDialog.title')" width="460px" :mask-closable="false" @update:show="emit('update:show', $event)">
    <div class="copy-form">
      <div class="form-group">
        <label class="form-label">{{ t('sshCopyDialog.key') }}</label>
        <FInput v-model:value="keyRef" disabled :placeholder="t('sshCopyDialog.currentKeyPlaceholder')" />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('sshCopyDialog.targetHost') }} <span style="color: var(--danger-color)">*</span></label>
        <FInput v-model:value="targetHost" :disabled="!!verifiedKey" :placeholder="t('sshCopyDialog.hostPlaceholder')" />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('common.port') }}</label>
        <FInputNumber v-model:value="targetPort" :min="1" :max="65535" :disabled="!!verifiedKey" style="width: 100%" />
      </div>
      <div v-if="verifiedKey" class="form-group">
        <label class="form-label">{{ t('sshCopyDialog.fingerprintLabel') }}</label>
        <FInput :value="verifiedKey" type="textarea" readonly :autosize="{ minRows: 2, maxRows: 4 }" />
        <FCheckbox v-model:checked="confirmChecked">{{ t('sshCopyDialog.confirmChecked') }}</FCheckbox>
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('common.username') }} <span style="color: var(--danger-color)">*</span></label>
        <FInput v-model:value="targetUser" :placeholder="t('sshCopyDialog.usernamePlaceholder')" />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('common.password') }} <span style="color: var(--danger-color)">*</span></label>
        <FInput v-model:value="targetPassword" type="password" show-password-on="click" :placeholder="t('sshCopyDialog.passwordPlaceholder')" />
      </div>
      <div class="form-hint">{{ t('sshCopyDialog.hint') }}</div>
    </div>
    <template #action>
      <FButton @click="emit('update:show', false)">{{ t('common.cancel') }}</FButton>
      <FButton type="primary" :loading="copying" @click="doCopy">{{ verifiedKey ? t('sshCopyDialog.deployConfirm') : t('sshCopyDialog.deploy') }}</FButton>
    </template>
  </FModal>
</template>

<style scoped>
.copy-form { display: flex; flex-direction: column; gap: 12px; }
.form-group { display: flex; flex-direction: column; gap: 4px; }
.form-label { font-size: 12px; color: var(--text-color-2); }
.form-hint { font-size: 11px; color: var(--text-color-3); line-height: 1.5; }
</style>
