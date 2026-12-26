<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, inject, computed, watch } from 'vue'
import { DocumentTextOutline } from '@vicons/ionicons5'
import { useMessage } from '../composables/useMessage'
import FModal from './fluent/FModal.vue'
import FInput from './fluent/FInput.vue'
import FInputNumber from './fluent/FInputNumber.vue'
import FSelect from './fluent/FSelect.vue'
import FButton from './fluent/FButton.vue'
import FDescriptions from './fluent/FDescriptions.vue'
import FCheckbox from './fluent/FCheckbox.vue'
import FRadioGroup from './fluent/FRadioGroup.vue'
import FScrollbar from './fluent/FScrollbar.vue'
import { Window } from '@wailsio/runtime'
import LeftToolBar from './LeftToolBar.vue'
import PluginPanel from './PluginPanel.vue'
import PluginManagerPanel from './PluginManagerPanel.vue'
import TopMenuBar from './TopMenuBar.vue'
import type { ActiveTabState } from './tabTypes'
import ResourceManager from './ResourceManager.vue'
import TabManager from './TabManager.vue'
import ExportDialog from './ExportDialog.vue'
import ImportDialog from './ImportDialog.vue'

import { SaveSession, CreateFolder, LoadSession, GetTree, UpdateSession } from '../../bindings/changeme/internal/services/sessionfileservice.js'
import { GetVersion } from '../../bindings/changeme/internal/services/versionservice.js'
import { GetConfig, SetShowSession, SetShowSerial, SetCustomTitlebar, SetPanelLayout } from '../../bindings/changeme/internal/services/configservice.js'
import { ListPorts } from '../../bindings/changeme/internal/services/serialservice.js'
import { ListShells } from '../../bindings/changeme/internal/services/localservice.js'
import { OpenUrl as BrowserOpenUrl } from '../../bindings/changeme/internal/services/browserservice.js'
import { PluginCall } from '../../bindings/changeme/internal/services/pluginservice.js'
import { useI18n } from 'vue-i18n'
import { ListKeys, DeleteKey } from '../../bindings/changeme/internal/services/globalkeyservice.js'
import { ScanBrowsers } from '../../bindings/changeme/internal/services/browserservice.js'
import { GetRdpTestServers } from '../../bindings/changeme/internal/services/rdpservice.js'
import KeyCreateDialog from './KeyCreateDialog.vue'
import SshCopyDialog from './SshCopyDialog.vue'
import FileEditor from './FileEditor.vue'
import type { FileEditorApi } from './FileEditor.vue'
import { useMcpBridge } from '../composables/useMcpBridge'
import { usePlugins } from '../composables/usePluginBridge'

const message = useMessage()
const { t } = useI18n()
const { status: mcpStatus, initMcpBridge, bindTabManager, bindOpenScriptHandler, criticalBlock } = useMcpBridge()
const {
  plugins,
  initPluginBridge, bindPluginTabManager, bindPluginToast,
  pluginToolbarViews: computeToolbarViews,
} = usePlugins()
// MCP 忙碌源:工具调用进行中(含槽外回读/只读工具)
const mcpBusySource = computed(() => {
  const s = mcpStatus.value
  if (!s.enabled || s.state !== 'running') return false
  return !!s.busy
})
// 熄灭防抖 900ms:短调用也至少完整可见一个闪烁周期;期间新忙碌立即恢复
const mcpBusy = ref(false)
let mcpBusyTimer: ReturnType<typeof setTimeout> | null = null
// 智能体独占锁持有者(GIL): 两次工具调用之间仍持续持有,持久展示"谁在操作"
const mcpLockLabel = computed(() => mcpStatus.value.lock?.label || '')
watch(mcpBusySource, (v) => {
  if (mcpBusyTimer) { clearTimeout(mcpBusyTimer); mcpBusyTimer = null }
  if (v) {
    mcpBusy.value = true
  } else {
    mcpBusyTimer = setTimeout(() => { mcpBusy.value = false; mcpBusyTimer = null }, 900)
  }
})
onBeforeUnmount(() => { if (mcpBusyTimer) clearTimeout(mcpBusyTimer) })

const emit = defineEmits<{
  (e: 'open-settings'): void
}>()

// 左侧面板三态: 资源管理器 / 插件管理器 / 插件视图 / 关闭
const leftPanel = ref<'resource' | 'plugins' | 'plugin' | 'none'>('resource')
// 当前激活的插件侧栏视图(左侧面板为 'plugin' 时显示其面板)
const activePluginView = ref<{ pluginID: string; viewID: string } | null>(null)
// 兼容原 showSessionManager 语义:资源面板是否开启(配置持久化)
const showSessionManager = computed(() => leftPanel.value === 'resource')
// 自绘标题栏开关(Frameless):决定 TopMenuBar 是否渲染窗口控制与拖拽区
const customTitlebar = ref(true)
const showAbout = ref(false)
const globalStatus = ref<{ text: string; row: number; col: number; encoding: string; hasTab: boolean }>({ text: t('shellPanel.notConnected'), row: 0, col: 0, encoding: '', hasTab: false })

function onTabStatus(info: { text: string; row: number; col: number; encoding: string; hasTab: boolean }) {
  globalStatus.value = info
}
const showSerial = ref(true)
const showToolbar = ref(true)
const showHelp = ref(true)
// 活动标签页状态快照:顶级菜单按活动标签页启用/禁用工具
const activeTabState = ref<ActiveTabState>({ hasTab: false, isTerminal: false, protocol: '', connected: false })
const appVersion = ref('0.1.2')
const showExport = ref(false)
const showImport = ref(false)
const sessionWidth = ref(220)
const isResizing = ref(false)
const tabManagerRef = ref<InstanceType<typeof TabManager> | null>(null)
const sessionManagerRef = ref<InstanceType<typeof ResourceManager> | null>(null)
const tabOrientation = ref('horizontal')
const verticalTabWidth = ref(180)

// 活动会话路径（资源管理器高亮 + 编辑菜单）
const activeSessionPath = ref<string | null>(null)

// Folder
const showNewFolder = ref(false)
const newFolderName = ref('')
const newFolderParent = ref('')

// Session dialog
const showSessionDialog = ref(false)
const isEditMode = ref(false)
const selectedProtocol = ref<'ssh' | 'sftp' | 'telnet' | 'serial' | 'http' | 'rdp' | 'vnc' | 'shell'>('ssh')

// Common fields
const sessName = ref('')
const sessCreated = ref('')
const sessUpdated = ref('')
const sessFolder = ref('')
const sessPath = ref('')

// SSH
const sshHost = ref('')
const sshPort = ref(22)
const sshUser = ref('')
const sshPassword = ref('')
const sshAuthMode = ref<'password' | 'key'>('password')
const sshKeyRef = ref('')
const keyList = ref<{ id: string; name: string; type: string; fingerprint: string }[]>([])
const showKeyCreate = ref(false)
const showKeyCopy = ref(false)

// Telnet
const telnetHost = ref('')
const telnetPort = ref(23)
const telnetAccount = ref('')
const telnetPassword = ref('')

// Serial
const serialDevice = ref('')
const serialBaud = ref(9600)
const serialDataBits = ref(8)
const serialStopBits = ref('1')
const serialParity = ref('none')

// Local shell
const localShell = ref('')
const localShells = ref<{ label: string; value: string }[]>([])
const scanningShells = ref(false)

// HTTP
const httpUrl = ref('')
const httpBrowser = ref('')
const browserList = ref<{ id: string; name: string; execPath: string; isDefault: boolean }[]>([])

// RDP
const rdpHost = ref('')
const rdpPort = ref(3389)
const rdpUser = ref('')
const rdpPassword = ref('')
const rdpTestServers = ref<{ label: string; value: string }[]>([])
const rdpTestSel = ref('')

// VNC
const vncHost = ref('')
const vncPort = ref(5900)
const vncUser = ref('')
const vncPassword = ref('')

async function loadRdpTestServers() {
  try {
    const raw = JSON.parse(await GetRdpTestServers())
    const list = Array.isArray(raw) ? raw : []
    rdpTestServers.value = list.map((s: any) => ({
      label: `${s.name} (${s.host}:${s.port})`,
      value: JSON.stringify(s),
    }))
  } catch {
    rdpTestServers.value = []
  }
}

function applyRdpTestServer(value: string) {
  try {
    const s = JSON.parse(value)
    rdpHost.value = s.host || ''
    rdpPort.value = s.port || 3389
    rdpUser.value = s.username || ''
    rdpPassword.value = s.password || ''
  } catch {}
}

async function loadBrowsers() {
  try {
    const raw = JSON.parse(await ScanBrowsers())
    browserList.value = Array.isArray(raw) ? raw : []
    if (!httpBrowser.value) {
      const def = browserList.value.find(b => b.id === 'default')
      if (def) httpBrowser.value = def.id
    }
  } catch {
    browserList.value = []
  }
}

const browserOptions = computed(() =>
  browserList.value.map(b => ({
    label: b.id === 'default' ? `${b.name}${t('shellPanel.defaultBrowser')}` : b.name + (b.isDefault ? t('shellPanel.defaultBrowser') : ''),
    value: b.id,
  })),
)

// 会话弹窗内 Tab：表单 / 元数据 / 高级
const sessionSide = ref<'settings' | 'meta' | 'advanced'>('settings')

// 现代安全加密算法（默认勾选）
const modernCiphers = [
  'aes256-gcm@openssh.com',
  'aes128-gcm@openssh.com',
  'chacha20-poly1305@openssh.com',
  'aes256-ctr',
  'aes192-ctr',
  'aes128-ctr',
]
// 兼容性加密算法
const legacyCiphers = [
  'aes256-cbc',
  'aes128-cbc',
  '3des-cbc',
  'blowfish-cbc',
  'twofish-cbc',
  'twofish256-cbc',
  'twofish128-cbc',
  'cast128-cbc',
  'arcfour',
  'arcfour256',
  'arcfour128',
]
const cipherGroups = [
  { label: t('shellPanel.cipherModern'), children: modernCiphers, cls: 'cipher-group-modern' },
  { label: t('shellPanel.cipherLegacy'), children: legacyCiphers, cls: 'cipher-group-legacy' },
]
const sessAllowedCiphers = ref<string[]>([])
function setModernCiphers() { sessAllowedCiphers.value = [...modernCiphers] }
function setAllCiphers() { sessAllowedCiphers.value = [...modernCiphers, ...legacyCiphers] }
function toggleCipher(cipher: string, checked: boolean) {
  if (checked) {
    if (!sessAllowedCiphers.value.includes(cipher)) sessAllowedCiphers.value = [...sessAllowedCiphers.value, cipher]
  } else {
    sessAllowedCiphers.value = sessAllowedCiphers.value.filter(c => c !== cipher)
  }
}
const sshAuthOptions = computed(() => [
  { label: t('shellPanel.passwordLogin'), value: 'password' },
  { label: t('shellPanel.keyLogin'), value: 'key' },
])

const serialBaudOptions = [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600].map(v => ({ label: String(v), value: v }))
const stopBitsOptions = [
  { label: '1', value: '1' },
  { label: '1.5', value: '1.5' },
  { label: '2', value: '2' },
]
const parityOptions = computed(() => [
  { label: t('shellPanel.parityNone'), value: 'none' },
  { label: 'Odd', value: 'odd' },
  { label: 'Even', value: 'even' },
  { label: 'Mark', value: 'mark' },
  { label: 'Space', value: 'space' },
])

// ==================== Config ====================

async function loadConfig() {
  try {
    const cfg = JSON.parse(await GetConfig())
    leftPanel.value = (cfg.view?.showSession ?? true) ? 'resource' : 'none'
    showSerial.value = cfg.view?.showSerial ?? true
    showToolbar.value = cfg.view?.showToolbar ?? true
    showHelp.value = cfg.view?.showHelp ?? true
    tabOrientation.value = cfg.view?.tabOrientation ?? 'horizontal'
    verticalTabWidth.value = cfg.view?.verticalTabWidth ?? 180
    customTitlebar.value = cfg.view?.customTitlebar ?? true
    sessionWidth.value = cfg.view?.sessionWidth ?? 220
    applyAssistant(!!(cfg.view?.showAssistant))
  } catch {}
}

// 智能助手总开关: 关闭时隐藏顶栏入口按钮,并联动收起资源管理器
// (收纳按钮已隐藏,若面板仍展开将无法操作)
const showAssistant = ref(false)

function applyAssistant(on: boolean) {
  const wasOn = showAssistant.value
  showAssistant.value = on
  if (!on) {
    if (leftPanel.value === 'resource') {
      leftPanel.value = 'none'
      SetShowSession(false).catch(() => {})
    }
  }
}

// 面板布局持久化: 前端只上报最新值,Go 侧周期写盘(1s)+窗口关闭必写,保护磁盘
function pushPanelLayout() {
  SetPanelLayout(sessionWidth.value).catch(() => {})
}

function toggleSessionManager() {
  leftPanel.value = leftPanel.value === 'resource' ? 'none' : 'resource'
  SetShowSession(leftPanel.value === 'resource').catch(() => message.error(t('shellPanel.saveConfigFailed')))
}

// 插件管理面板(VSCode 扩展视图风格): 与资源管理器共用侧栏容器与宽度
function togglePluginManager() {
  leftPanel.value = leftPanel.value === 'plugins' ? 'none' : 'plugins'
}

// 插件详情: 每个插件至多一个详情标签页, 已存在则激活定位
function openPluginDetail(pluginID: string) {
  tabManagerRef.value?.openPluginDetailTab(pluginID)
}

// ==================== 插件侧栏视图 ====================

// 已启用插件的工具栏视图项(ref 源自插件桥单例)
const pluginViews = computed(() => computeToolbarViews(plugins))

// 当前激活插件视图标识(工具栏高亮)
const activePluginViewKey = computed(() =>
  leftPanel.value === 'plugin' && activePluginView.value
    ? `${activePluginView.value.pluginID}:${activePluginView.value.viewID}`
    : null)

// 当前激活标签页的协议(视图点击钩子型插件: 图标高亮跟随工具标签页激活态)
const activeTabProtocol = computed(() => activeTabState.value.protocol)

// 激活的插件视图失效(插件崩溃/禁用/视图注销)时回落关闭面板;
// 同时关闭已停用/卸载插件打开的全部标签页(主界面不再保留其内容)。
watch(pluginViews, (views, old) => {
  if (old) {
    const alive = new Set(views.map(v => v.pluginID))
    for (const pid of new Set(old.map(v => v.pluginID))) {
      if (!alive.has(pid)) {
        tabManagerRef.value?.closePluginTabsOf(pid)
        if (activePluginView.value?.pluginID === pid) {
          activePluginView.value = null
          if (leftPanel.value === 'plugin') leftPanel.value = 'none'
        }
      }
    }
  }
  if (activePluginView.value && !views.some(v => v.pluginID === activePluginView.value!.pluginID && v.viewID === activePluginView.value!.viewID)) {
    activePluginView.value = null
    if (leftPanel.value === 'plugin') leftPanel.value = 'none'
  }
})

/** togglePluginView 点击工具栏插件图标。
 * 声明了 viewClickRpc 的插件(如 ping): 点图标 = 调该 RPC 打开/定位其工具标签页, 不展开侧栏;
 * 其余插件: 同图标再点关闭, 否则切换到该插件面板。 */
function togglePluginView(view: { pluginID: string; viewID: string }) {
  const summary = plugins.value.find(p => p.id === view.pluginID)
  if (summary?.viewClickRpc) {
    PluginCall(view.pluginID, summary.viewClickRpc, '{}').catch(e =>
      message.error(String(e?.message || e)))
    return
  }
  if (leftPanel.value === 'plugin' && activePluginView.value?.pluginID === view.pluginID && activePluginView.value?.viewID === view.viewID) {
    leftPanel.value = 'none'
    activePluginView.value = null
    return
  }
  activePluginView.value = { pluginID: view.pluginID, viewID: view.viewID }
  leftPanel.value = 'plugin'
}

// 自绘标题栏即时切换:设置弹窗开关 → config-changed → loadConfig 刷新本值 → Frameless 往返
watch(customTitlebar, v => {
  Window.SetFrameless(v).catch(() => {})
})

function toggleSerial() {
  showSerial.value = !showSerial.value
  SetShowSerial(showSerial.value).catch(() => message.error(t('shellPanel.saveConfigFailed')))
}

// ==================== Resize ====================

// 侧栏边框拖宽(资源管理器/插件面板共用同一宽度)
let resizeOffset = 0
function startResize(e: PointerEvent) {
  isResizing.value = true
  resizeOffset = e.clientX - sessionWidth.value
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}
function onResize(e: PointerEvent) {
  if (!isResizing.value) return
  const w = e.clientX - resizeOffset
  if (w < 60) {
    // 拖到阈值以下: 收起侧栏(资源/插件两种面板一致, 可从工具栏重新打开)
    leftPanel.value = 'none'
    sessionWidth.value = 0
    return
  }
  // 只调宽度, 不动面板归属 —— 插件面板拖宽时不许被顶回资源管理器
  sessionWidth.value = Math.max(60, Math.min(w, 600))
}
function stopResize() {
  if (isResizing.value) {
    isResizing.value = false
    // 保留拖出的宽度; 仅收起态回落默认值(下次打开不至于 0 宽)
    sessionWidth.value = leftPanel.value === 'none' ? 220 : Math.max(60, Math.min(sessionWidth.value, 600))
    pushPanelLayout()
  }
}


// ==================== 窄窗自适应 ====================

// 窗口宽度低于阈值时,资源管理器/AI 面板改为浮层弹出(覆盖标签页,不挤压终端区)。
// 层级: 标签页 < 资源管理器(600) < AI 面板(700) < AI 最大化(800)。
const NARROW_THRESHOLD = 1000
const isNarrow = ref(window.innerWidth < NARROW_THRESHOLD)
function updateNarrow() {
  isNarrow.value = window.innerWidth < NARROW_THRESHOLD
}

// ==================== Validation ====================

function validateName(name: string): string | null {
  if (!name || name.trim().length === 0) return t('shellPanel.nameRequired')
  if (name.length > 255) return t('shellPanel.nameTooLong')
  if (name !== name.trim()) return t('shellPanel.nameTrimError')
  if (/[<>:"\/\\|?*]/.test(name)) return t('shellPanel.nameInvalidChars')
  if (/[.]$/.test(name) || /\s$/.test(name)) return t('shellPanel.nameTrailingDot')
  return null
}

function validateSSH(): string | null {
  if (!sshHost.value.trim()) return t('shellPanel.sshHostRequired')
  if (sshPort.value < 1 || sshPort.value > 65535) return t('shellPanel.sshPortRange')
  if (sshAuthMode.value === 'key' && !sshKeyRef.value) return t('shellPanel.sshKeyRequired')
  return null
}

function validateTelnet(): string | null {
  if (!telnetHost.value.trim()) return t('shellPanel.telnetHostRequired')
  if (telnetPort.value < 1 || telnetPort.value > 65535) return t('shellPanel.telnetPortRange')
  return null
}

function validateSerial(): string | null {
  if (!serialDevice.value.trim()) return t('shellPanel.serialDeviceRequired')
  return null
}

function validateHttp(): string | null {
  const url = httpUrl.value.trim()
  if (!url) return t('shellPanel.urlRequired')
  const lower = url.toLowerCase()
  if (!lower.startsWith('http://') && !lower.startsWith('https://')) {
    return t('shellPanel.urlScheme')
  }
  return null
}

function validateRdp(): string | null {
  if (!rdpHost.value.trim()) return t('shellPanel.rdpHostRequired')
  if (rdpPort.value < 1 || rdpPort.value > 65535) return t('shellPanel.rdpPortRange')
  return null
}

function validateVnc(): string | null {
  if (!vncHost.value.trim()) return t('shellPanel.vncHostRequired')
  if (vncPort.value < 1 || vncPort.value > 65535) return t('shellPanel.vncPortRange')
  return null
}

function validateShell(): string | null {
  return null
}

function validateCurrent(): string | null {
  const nameErr = validateName(sessName.value.trim())
  if (nameErr) return nameErr
  switch (selectedProtocol.value) {
    case 'ssh':
    case 'sftp':
      return validateSSH()
    case 'telnet': return validateTelnet()
    case 'serial': return validateSerial()
    case 'http': return validateHttp()
    case 'rdp': return validateRdp()
    case 'vnc': return validateVnc()
    case 'shell': return validateShell()
    default: return t('shellPanel.unknownProtocol')
  }
}

// ==================== Key management ====================

async function loadKeyList() {
  try {
    const raw = JSON.parse(await ListKeys())
    keyList.value = Array.isArray(raw) ? raw : []
  } catch {
    keyList.value = []
  }
}

const keyOptions = computed(() => keyList.value.map(k => ({ label: `${k.name} (${k.type})`, value: `key://${k.name}` })))

function openKeyCreate() {
  showKeyCreate.value = true
}

async function handleKeyCreated() {
  showKeyCreate.value = false
  await loadKeyList()
}

async function handleDeleteKey(keyRef: string) {
  const entry = keyList.value.find(k => `key://${k.name}` === keyRef)
  if (!entry) return
  try {
    await DeleteKey(entry.id)
    await loadKeyList()
    if (sshKeyRef.value === keyRef) sshKeyRef.value = ''
    message.success(t('shellPanel.keyDeleted'))
  } catch (e: any) {
    message.error(t('shellPanel.deleteFailed', { err: e.message || e }))
  }
}

function openKeyCopy() {
  showKeyCopy.value = true
}

async function handleKeyCopied() {
  showKeyCopy.value = false
}

// ==================== Build TOML ====================

function nowStr() {
  return new Date().toLocaleString('sv-SE').replace('T', ' ')
}

function escapeToml(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')
}

function buildSshToml(name: string, protocol: 'ssh' | 'sftp' = 'ssh'): string {
  let toml = `name = "${escapeToml(name)}"\nhost = "${escapeToml(sshHost.value)}"\nport = ${sshPort.value}\nusername = "${escapeToml(sshUser.value)}"\nprotocol = "${protocol}"\n`
  if (sshAuthMode.value === 'key') {
    toml += `authMode = "key"\nkey = "${escapeToml(sshKeyRef.value)}"\n`
  } else {
    toml += `password = "${escapeToml(sshPassword.value)}"\n`
  }
  toml += `notes = ""\ncreated = "${escapeToml(sessCreated.value || nowStr())}"\nupdated = "${escapeToml(nowStr())}"\n`
  if (sessAllowedCiphers.value.length > 0) {
    toml += `allowedCiphers = [${sessAllowedCiphers.value.map(c => `"${escapeToml(c)}"`).join(', ')}]\n`
  }
  return toml
}

function buildTelnetToml(name: string): string {
  return `name = "${escapeToml(name)}"\nhost = "${escapeToml(telnetHost.value)}"\nport = ${telnetPort.value}\nusername = "${escapeToml(telnetAccount.value)}"\npassword = "${escapeToml(telnetPassword.value)}"\nprotocol = "telnet"\nnotes = ""\ncreated = "${escapeToml(sessCreated.value || nowStr())}"\nupdated = "${escapeToml(nowStr())}"\n`
}

function buildSerialToml(name: string): string {
  return `name = "${escapeToml(name)}"\nhost = "${escapeToml(serialDevice.value)}"\nport = ${serialBaud.value}\nprotocol = "serial"\ndataBits = ${serialDataBits.value}\nstopBits = "${escapeToml(serialStopBits.value)}"\nparity = "${escapeToml(serialParity.value)}"\nnotes = ""\ncreated = "${escapeToml(sessCreated.value || nowStr())}"\nupdated = "${escapeToml(nowStr())}"\n`
}

function buildHttpToml(name: string): string {
  return `name = "${escapeToml(name)}"\nurl = "${escapeToml(httpUrl.value.trim())}"\nprotocol = "http"\nbrowser = "${escapeToml(httpBrowser.value)}"\nnotes = ""\ncreated = "${escapeToml(sessCreated.value || nowStr())}"\nupdated = "${escapeToml(nowStr())}"\n`
}

function buildRdpToml(name: string): string {
  return `name = "${escapeToml(name)}"\nhost = "${escapeToml(rdpHost.value.trim())}"\nport = ${rdpPort.value}\nusername = "${escapeToml(rdpUser.value)}"\npassword = "${escapeToml(rdpPassword.value)}"\nprotocol = "rdp"\nnotes = ""\ncreated = "${escapeToml(sessCreated.value || nowStr())}"\nupdated = "${escapeToml(nowStr())}"\n`
}

function buildVncToml(name: string): string {
  return `name = "${escapeToml(name)}"\nhost = "${escapeToml(vncHost.value.trim())}"\nport = ${vncPort.value}\nusername = "${escapeToml(vncUser.value)}"\npassword = "${escapeToml(vncPassword.value)}"\nprotocol = "vnc"\nnotes = ""\ncreated = "${escapeToml(sessCreated.value || nowStr())}"\nupdated = "${escapeToml(nowStr())}"\n`
}

function buildShellToml(name: string): string {
  const shellRef = escapeToml(localShell.value)
  return `name = "${escapeToml(name)}"\nhost = "${shellRef}"\nport = 0\nprotocol = "shell"\nnotes = ""\ncreated = "${escapeToml(sessCreated.value || nowStr())}"\nupdated = "${escapeToml(nowStr())}"\n`
}

function buildToml(name: string): string {
  switch (selectedProtocol.value) {
    case 'ssh': return buildSshToml(name, 'ssh')
    case 'sftp': return buildSshToml(name, 'sftp')
    case 'telnet': return buildTelnetToml(name)
    case 'serial': return buildSerialToml(name)
    case 'http': return buildHttpToml(name)
    case 'rdp': return buildRdpToml(name)
    case 'vnc': return buildVncToml(name)
    case 'shell': return buildShellToml(name)
    default: return ''
  }
}

// ==================== Duplicate check ====================

async function checkDuplicate(parentPath: string, name: string, isDir: boolean): Promise<boolean> {
  try {
    const tree = JSON.parse(await GetTree()) || []
    let siblings = tree
    if (parentPath && parentPath !== '.') {
      const parts = parentPath.split('/')
      let current = tree
      for (const part of parts) {
        const node = current.find((n: any) => n.name === part && n.isDir)
        if (node?.children) current = node.children
      }
      siblings = current
    }
    return siblings.some((n: any) => n.name === name && n.isDir === isDir)
  } catch {
    return false
  }
}

async function getDefaultName(parentPath: string, base: string, isDir: boolean): Promise<string> {
  try {
    const tree = JSON.parse(await GetTree()) || []
    let sib = tree
    if (parentPath && parentPath !== '.') {
      const parts = parentPath.split('/')
      let current = tree
      for (const part of parts) {
        const node = current.find((n: any) => n.name === part && n.isDir)
        if (node?.children) current = node.children
      }
      sib = current
    }
    const existing = sib.filter((n: any) => n.isDir === isDir).map((n: any) => n.name)
    if (!existing.includes(base)) return base
    let c = 2
    while (existing.includes(`${base}(${c})`)) c++
    return `${base}(${c})`
  } catch {
    return base
  }
}

// ==================== Folder ====================

async function handleNewFolder(parentPath: string) {
  newFolderName.value = await getDefaultName(parentPath, t('shellPanel.newFolderTitle'), true)
  newFolderParent.value = parentPath
  showNewFolder.value = true
}

async function handleCreateFolder() {
  let n = newFolderName.value.trim()
  if (!n) n = await getDefaultName(newFolderParent.value, t('shellPanel.newFolderTitle'), true)
  const err = validateName(n)
  if (err) { message.error(err); return }
  if (await checkDuplicate(newFolderParent.value, n, true)) { message.error(t('shellPanel.duplicateFolder')); return }
  try {
    await CreateFolder((newFolderParent.value ? newFolderParent.value + '/' : '') + n)
    showNewFolder.value = false
    message.success(t('shellPanel.created'))
  } catch (e: any) {
    message.error(t('shellPanel.failed', { err: e.message || e }))
  }
}

// ==================== Session ====================

const serialPorts = ref<{ label: string; value: string }[]>([])
const scanningPorts = ref(false)

async function refreshSerialPorts() {
  scanningPorts.value = true
  try {
    const raw = await ListPorts()
    const ports = JSON.parse(raw) as unknown
    serialPorts.value = Array.isArray(ports) ? ports.map((p: string) => ({ label: p, value: p })) : []
    if (serialPorts.value.length > 0 && !serialDevice.value) {
      serialDevice.value = serialPorts.value[0].value
    }
  } catch {
    serialPorts.value = []
  } finally {
    scanningPorts.value = false
  }
}

watch(selectedProtocol, (v) => {
  if (v === 'serial') refreshSerialPorts()
  if (v === 'shell') refreshShells()
})

async function refreshShells() {
  scanningShells.value = true
  try {
    const raw = await ListShells()
    const list = JSON.parse(raw) as { name: string; path: string }[]
    localShells.value = Array.isArray(list) ? list.map((s) => ({ label: s.name, value: s.path })) : []
  } catch {
    localShells.value = []
  } finally {
    scanningShells.value = false
  }
}

function resetSshFields() { sshHost.value = ''; sshPort.value = 22; sshUser.value = ''; sshPassword.value = ''; sshAuthMode.value = 'password'; sshKeyRef.value = ''; sessAllowedCiphers.value = [] }
function resetTelnetFields() { telnetHost.value = ''; telnetPort.value = 23; telnetAccount.value = ''; telnetPassword.value = '' }
function resetSerialFields() { serialDevice.value = ''; serialBaud.value = 9600; serialDataBits.value = 8; serialStopBits.value = '1'; serialParity.value = 'none' }
function resetHttpFields() { httpUrl.value = ''; httpBrowser.value = '' }
function resetRdpFields() { rdpHost.value = ''; rdpPort.value = 3389; rdpUser.value = ''; rdpPassword.value = ''; rdpTestSel.value = '' }
function resetVncFields() { vncHost.value = ''; vncPort.value = 5900; vncUser.value = ''; vncPassword.value = '' }
function resetShellFields() { localShell.value = ''; localShells.value = [] }
function resetAllFields() {
  sessName.value = ''; sessCreated.value = ''; sessUpdated.value = ''; sessFolder.value = ''; sessPath.value = ''
  resetSshFields(); resetTelnetFields(); resetSerialFields(); resetHttpFields(); resetRdpFields(); resetVncFields(); resetShellFields()
}

function openNewSession(folderPath: string, protocol: 'ssh' | 'sftp' | 'telnet' | 'serial' | 'http' | 'rdp' | 'vnc' | 'shell' = 'ssh') {
  resetAllFields()
  selectedProtocol.value = protocol
  sessFolder.value = folderPath
  sessionSide.value = 'settings'
  isEditMode.value = false
  showSessionDialog.value = true
  if (protocol === 'http') loadBrowsers()
  if (protocol === 'rdp') loadRdpTestServers()
}

async function handleCreateSession() {
  const err = validateCurrent()
  if (err) { message.error(err); return }
  const name = sessName.value.trim()
  if (await checkDuplicate(sessFolder.value || '.', name, false)) { message.error(t('shellPanel.duplicateSession')); return }
  try {
    await SaveSession(sessFolder.value || '.', buildToml(name))
    showSessionDialog.value = false
    message.success(t('shellPanel.created'))
  } catch (e: any) { message.error(t('shellPanel.failed', { err: e.message || e })) }
}

// ==================== Edit session ====================

async function openEditSession(path: string) {
  try {
    const meta = JSON.parse(await LoadSession(path))
    sessName.value = meta.name || ''
    sessPath.value = path
    sessFolder.value = path.substring(0, path.lastIndexOf('/'))
    sessCreated.value = meta.created || ''
    sessUpdated.value = meta.updated || ''
    selectedProtocol.value = meta.protocol === 'serial' ? 'serial' : (meta.protocol === 'telnet' ? 'telnet' : (meta.protocol === 'sftp' ? 'sftp' : (meta.protocol === 'http' ? 'http' : (meta.protocol === 'rdp' ? 'rdp' : (meta.protocol === 'vnc' ? 'vnc' : (meta.protocol === 'shell' ? 'shell' : 'ssh'))))))
    switch (selectedProtocol.value) {
      case 'ssh':
      case 'sftp':
        sshHost.value = meta.host || ''
        sshPort.value = meta.port || 22
        sshUser.value = meta.username || ''
        sshPassword.value = meta.password || ''
        sshAuthMode.value = meta.authMode === 'key' ? 'key' : 'password'
        sshKeyRef.value = meta.key || ''
        sessAllowedCiphers.value = meta.allowedCiphers?.length > 0 ? meta.allowedCiphers : [...modernCiphers]
        break
      case 'telnet':
        telnetHost.value = meta.host || ''
        telnetPort.value = meta.port || 23
        telnetAccount.value = meta.username || ''
        telnetPassword.value = meta.password || ''
        break
      case 'serial':
        serialDevice.value = meta.host || ''
        serialBaud.value = meta.port || 9600
        serialDataBits.value = meta.dataBits || 8
        serialStopBits.value = meta.stopBits || '1'
        serialParity.value = meta.parity || 'none'
        break
      case 'http':
        httpUrl.value = meta.url || ''
        httpBrowser.value = meta.browser || ''
        loadBrowsers()
        break
      case 'rdp':
        rdpHost.value = meta.host || ''
        rdpPort.value = meta.port || 3389
        rdpUser.value = meta.username || ''
        rdpPassword.value = meta.password || ''
        loadRdpTestServers()
        break
      case 'vnc':
        vncHost.value = meta.host || ''
        vncPort.value = meta.port || 5900
        vncUser.value = meta.username || ''
        vncPassword.value = meta.password || ''
        break
      case 'shell':
        localShell.value = meta.host || ''
        refreshShells()
        break
    }
    sessionSide.value = 'settings'
    isEditMode.value = true
    showSessionDialog.value = true
  } catch (e: any) { console.error(e) }
}

async function handleUpdateSession() {
  const err = validateCurrent()
  if (err) { message.error(err); return }
  const name = sessName.value.trim()
  try {
    await UpdateSession(sessPath.value, buildToml(name))
    showSessionDialog.value = false
    message.success(t('shellPanel.saved'))
  } catch (e: any) { message.error(t('shellPanel.failed', { err: e.message || e })) }
}

// ==================== Tab ====================

function handleSelectSession(path: string) {
  activeSessionPath.value = path
  tabManagerRef.value?.openSession(path)
}

// ==================== Menu actions ====================

function handleEditActiveSession() {
  const tm = tabManagerRef.value
  if (!tm) return
  const path = tm.getActiveSessionPath()
  if (!path) {
    message.info(t('shellPanel.notEditable'))
    return
  }
  openEditSession(path)
}

function handleRenameSelected() {
  sessionManagerRef.value?.renameSelected()
}

function handleDeleteSelected() {
  sessionManagerRef.value?.deleteSelected()
}

function handleExit() {
  Window.Close()
}

function handleSerialConnect(portName: string, baudRate: number, dataBits: number, stopBits: string, parity: string) {
  tabManagerRef.value?.openSerial(portName, baudRate, dataBits, stopBits, parity)
}

// 脚本管理器双击文件:在标签页中打开文件编辑器(同文件只保留一个标签页,重复打开则激活已有标签页)
// 返回标签页 ID(供 MCP open_script/script_write 复用同一打开路径)
function handleOpenFile(path: string): string | null {
  const tm = tabManagerRef.value
  if (!tm) return null
  const existing = tm.activateFileTab(path)
  if (existing) return existing
  const name = path.split('/').pop() || path
  let tabId = ''
  let editorApi: FileEditorApi | null = null
  tabId = tm.openComponentTab({
    title: name,
    component: FileEditor,
    props: {
      filePath: path,
      fileName: name,
      onApiReady: (api: FileEditorApi) => { editorApi = api },
      onDirtyChange: (dirty: boolean) => { if (tabId) tm.updateComponentTab(tabId, { dirty }) },
      onCursorChange: (row: number, col: number) => { tm.reportCursor(row, col) },
    },
    icon: DocumentTextOutline,
    color: '#6e9fc7',
    status: 'idle',
    dirty: false,
    onClose: (): boolean | Promise<boolean> => {
      if (!editorApi || !editorApi.isDirty()) return true
      const api = editorApi
      return new Promise<boolean>(resolve => {
        editorClosePending.value.push({ fileName: name, api, resolve })
      })
    },
  }) || ''
  return tabId || null
}

// 文件编辑器未保存关闭确认:保存并关闭 / 不保存关闭 / 取消(连续关闭多个脏文件时排队)
interface EditorCloseReq { fileName: string; api: FileEditorApi; resolve: (v: boolean) => void }
const editorClosePending = ref<EditorCloseReq[]>([])

async function confirmEditorCloseSave() {
  const pending = editorClosePending.value[0]
  if (!pending) return
  editorClosePending.value = editorClosePending.value.slice(1)
  const ok = await pending.api.save()
  pending.resolve(ok)
}

function confirmEditorCloseDiscard() {
  const pending = editorClosePending.value[0]
  if (!pending) return
  editorClosePending.value = editorClosePending.value.slice(1)
  pending.resolve(true)
}

function cancelEditorClose() {
  const pending = editorClosePending.value[0]
  if (!pending) return
  editorClosePending.value = editorClosePending.value.slice(1)
  pending.resolve(false)
}

// ==================== Menu actions ====================

function handleToolAction(key: string) {
  const tm = tabManagerRef.value
  if (!tm) return
  switch (key) {
    case 'sftp': tm.openSftp(); break
    case 'exec-script': tm.openScriptDialog(); break
    case 'copy-selection': tm.copySelection(); break
    case 'paste-terminal': tm.pasteClipboard(); break
    case 'export-log': tm.exportLog(); break
    case 'clear-scrollback': tm.clearScrollback(); break
    case 'clear-screen': tm.clearScreen(); break
  }
}

function onConfigChanged() { loadConfig() }

// 用系统默认浏览器打开外部链接
async function openExternal(url: string) {
  const err = await BrowserOpenUrl('', url)
  if (err) message.error(t('shellPanel.openLinkFailed', { err }))
}

onMounted(() => {
  loadConfig()
  window.addEventListener('config-changed', onConfigChanged)
  window.addEventListener('resize', updateNarrow)
  GetVersion().then(v => { appVersion.value = v }).catch(() => {})

  // MCP 桥接初始化:订阅事件 + 注入命令路由(MCP 操作与用户操作走同一 UI 路径)
  initMcpBridge()
  bindTabManager({
    listTabs: () => tabManagerRef.value?.listTabs() ?? [],
    openSession: async (sessionPath: string) => {
      if (!tabManagerRef.value) return null
      const tabId = await tabManagerRef.value.openSession(sessionPath)
      return tabId || null
    },
    mcpTerminalSend: (tabId: string, text: string, needPasteConfirm: boolean, activateTab: boolean) =>
      tabManagerRef.value?.mcpTerminalSend(tabId, text, needPasteConfirm, activateTab) ?? Promise.resolve({ ok: false, note: 'tab manager not ready' }),
    mcpCloseTab: (tabId: string, activateTab: boolean) =>
      tabManagerRef.value?.mcpCloseTab(tabId, activateTab) ?? Promise.resolve({ ok: false, note: 'tab manager not ready' }),
  })
  bindOpenScriptHandler(async (filePath: string) => handleOpenFile(filePath))

  // 插件桥接初始化:订阅注册表/标签页事件 + 注入 TabManager 能力与 Toast 落点
  initPluginBridge()
  bindPluginTabManager({
    openPluginTab: async payload => { await tabManagerRef.value?.openPluginTab(payload) },
    closePluginTab: (pluginID, tabKey) => tabManagerRef.value?.closePluginTab(pluginID, tabKey),
    setPluginTabTitle: (pluginID, tabKey, title) => tabManagerRef.value?.setPluginTabTitle(pluginID, tabKey, title),
    reloadPluginTabs: async pluginID => { await tabManagerRef.value?.reloadPluginTabs(pluginID) },
  })
  bindPluginToast((msg, level) => {
    if (level === 'error') message.error(msg)
    else if (level === 'warning') message.warning(msg)
    else if (level === 'success') message.success(msg)
    else message.info(msg)
  })

})

onBeforeUnmount(() => {
  window.removeEventListener('config-changed', onConfigChanged)
  window.removeEventListener('resize', updateNarrow)
})
</script>

<template>
  <div class="shell-panel">
    <!-- 顶部菜单栏:左菜单 + 拖拽区 + 收纳按钮 + 窗口控制(Frameless 模式) -->
    <TopMenuBar
      :show-session="showSessionManager"
      :show-assistant="showAssistant"
      :active-tab-state="activeTabState"
      :frameless-enabled="customTitlebar"
      @toggle-session="toggleSessionManager"
      @new-session="openNewSession('')"
      @new-folder="handleNewFolder('')"
      @import-sessions="showImport = true"
      @export-sessions="showExport = true"
      @exit="handleExit"
      @edit-active-session="handleEditActiveSession"
      @rename-selected="handleRenameSelected"
      @delete-selected="handleDeleteSelected"
      @tool-action="handleToolAction"
      @about="showAbout = true"
      @view-docs="openExternal('https://github.com/dingtongbin/AceShell')"
    />
    <div class="shell-body" @pointermove="onResize" @pointerup="stopResize" @pointerleave="stopResize">
      <LeftToolBar
        :show-session="leftPanel === 'resource'"
        :show-plugins="leftPanel === 'plugins'"
        :plugin-views="pluginViews"
        :active-plugin-view="activePluginViewKey"
        :active-tab-protocol="activeTabProtocol"
        @toggle-session="toggleSessionManager"
        @toggle-plugins="togglePluginManager"
        @toggle-plugin-view="togglePluginView"
        @open-settings="emit('open-settings')"
      />
      <div class="right-area">
        <div class="right-content">
          <div v-show="leftPanel !== 'none'" class="shell-sidebar" :class="{ 'sidebar-overlay': isNarrow }" :style="{ width: leftPanel !== 'none' ? sessionWidth + 'px' : '0px', minWidth: leftPanel !== 'none' ? '60px' : '0px' }">
        <ResourceManager
          v-show="leftPanel === 'resource'"
          ref="sessionManagerRef"
          :style="{ width: leftPanel === 'resource' ? sessionWidth + 'px' : '0px', minWidth: leftPanel === 'resource' ? '60px' : '0px' }"
          :width="sessionWidth"
          :show-serial="showSerial"
          :active-session-path="activeSessionPath"
          @select="handleSelectSession"
          @new-folder="handleNewFolder"
          @new-session="openNewSession"
          @edit-session="openEditSession"
          @import-sessions="showImport = true"
          @export-sessions="showExport = true"
          @refresh="() => {}"
          @connect="handleSerialConnect"
          @open-file="handleOpenFile"
          @close="toggleSessionManager"
        />
        <!-- 插件侧栏面板(与资源管理器共享侧栏容器; 常驻保活) -->
        <template v-for="pv in pluginViews" :key="pv.pluginID + ':' + pv.viewID">
          <PluginPanel
            v-show="leftPanel === 'plugin' && activePluginViewKey === pv.pluginID + ':' + pv.viewID"
            :view="pv"
            :active="leftPanel === 'plugin' && activePluginViewKey === pv.pluginID + ':' + pv.viewID"
            @close="leftPanel = 'none'; activePluginView = null"
          />
        </template>
        <!-- 插件管理面板(VSCode 扩展视图风格; 常驻保活) -->
        <PluginManagerPanel
          v-show="leftPanel === 'plugins'"
          @open-detail="openPluginDetail"
        />
      </div>
      <div v-if="leftPanel !== 'none'" class="resize-handle" :class="{ 'handle-overlay': isNarrow }" :style="{ left: sessionWidth + 'px' }" @pointerdown="startResize" />
      <div class="tab-area" :class="{ 'mcp-busy': mcpBusy }">
        <div v-if="mcpBusy" class="mcp-tab-mask" @click.stop @contextmenu.stop.prevent @mousedown.stop @wheel.stop />
        <div v-if="mcpLockLabel" class="mcp-lock-badge">
          <span class="mcp-lock-dot" /><span class="mcp-lock-text">{{ t('mcp.lockBadge', { agent: mcpLockLabel }) }}</span>
        </div>
        <TabManager ref="tabManagerRef" :show-toolbar="showToolbar" :tab-orientation="tabOrientation" :vertical-tab-width="verticalTabWidth"
          @new-ssh="openNewSession('', 'ssh')" @new-telnet="openNewSession('', 'telnet')" @new-serial="openNewSession('', 'serial')" @status="onTabStatus" @active-tab-state="(s) => { activeTabState = s }" />
      </div>
        </div>
      <div class="global-status-bar">
        <span v-if="globalStatus.text" class="gs-left">{{ globalStatus.text }}</span>
        <span v-if="globalStatus.hasTab && globalStatus.encoding" class="gs-encoding">{{ globalStatus.encoding }}</span>
        <span v-if="globalStatus.hasTab" class="gs-cursor">行 {{ globalStatus.row }}, 列 {{ globalStatus.col }}</span>
      </div>
      </div>
    </div>

    <!-- Folder dialog -->
    <FModal v-model:show="showNewFolder" :title="t('shellPanel.newFolderTitle')" width="360px" :mask-closable="false">
      <div class="form-group"><label class="form-label">{{ t('common.name') }} <span class="required">*</span></label><FInput v-model:value="newFolderName" @keyup.enter="handleCreateFolder" /></div>
      <template #action><FButton @click="showNewFolder = false">{{ t('common.cancel') }}</FButton><FButton type="primary" @click="handleCreateFolder">{{ t('common.create') }}</FButton></template>
    </FModal>

    <!-- Session dialog (new / edit) -->
    <FModal v-model:show="showSessionDialog" :title="isEditMode ? t('shellPanel.editSession') : t('shellPanel.newSession')" width="720px" :mask-closable="false">
      <div class="session-dialog">
        <FScrollbar style="width: 140px; flex-shrink: 0;">
          <div class="session-type-list">
            <div class="type-item" :class="{ active: selectedProtocol === 'ssh' }" @click="selectedProtocol = 'ssh'">
              <span class="type-name">SSH</span>
              <span class="type-desc">{{ t('shellPanel.sshDesc') }}</span>
            </div>
            <div class="type-item" :class="{ active: selectedProtocol === 'sftp' }" @click="selectedProtocol = 'sftp'">
              <span class="type-name">SFTP</span>
              <span class="type-desc">{{ t('shellPanel.sftpDesc') }}</span>
            </div>
            <div class="type-item" :class="{ active: selectedProtocol === 'telnet' }" @click="selectedProtocol = 'telnet'">
              <span class="type-name">Telnet</span>
              <span class="type-desc">{{ t('shellPanel.telnetDesc') }}</span>
            </div>
            <div class="type-item" :class="{ active: selectedProtocol === 'serial' }" @click="selectedProtocol = 'serial'">
              <span class="type-name">{{ t('shellPanel.serialType') }}</span>
              <span class="type-desc">{{ t('shellPanel.serialDesc') }}</span>
            </div>
            <div class="type-item" :class="{ active: selectedProtocol === 'http' }" @click="selectedProtocol = 'http'; loadBrowsers()">
              <span class="type-name">HTTP</span>
              <span class="type-desc">{{ t('shellPanel.httpDesc') }}</span>
            </div>
            <div class="type-item" :class="{ active: selectedProtocol === 'rdp' }" @click="selectedProtocol = 'rdp'; loadRdpTestServers()">
              <span class="type-name">RDP</span>
              <span class="type-desc">{{ t('shellPanel.rdpDesc') }}</span>
            </div>
            <div class="type-item" :class="{ active: selectedProtocol === 'vnc' }" @click="selectedProtocol = 'vnc'">
              <span class="type-name">VNC</span>
              <span class="type-desc">{{ t('shellPanel.vncDesc') }}</span>
            </div>
            <div class="type-item" :class="{ active: selectedProtocol === 'shell' }" @click="selectedProtocol = 'shell'; refreshShells()">
              <span class="type-name">{{ t('shellPanel.shellType') }}</span>
              <span class="type-desc">{{ t('shellPanel.shellDesc') }}</span>
            </div>
          </div>
        </FScrollbar>
        <FScrollbar style="flex: 1; min-width: 0;">
          <div class="session-main">
            <div v-if="sessionSide === 'settings'" class="anim-fade">
            <div class="form-group"><label class="form-label">{{ t('common.name') }} <span class="required">*</span></label><FInput v-model:value="sessName" :placeholder="t('shellPanel.sessionName')" /></div>
            <template v-if="selectedProtocol === 'ssh' || selectedProtocol === 'sftp'">
              <div class="form-group"><label class="form-label">{{ t('shellPanel.ipAddress') }} <span class="required">*</span></label><FInput v-model:value="sshHost" :placeholder="t('shellPanel.ipOrDomain')" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.port') }}</label><FInputNumber v-model:value="sshPort" :min="1" :max="65535" style="width: 100%" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.username') }}</label><FInput v-model:value="sshUser" :placeholder="t('shellPanel.emptyAtConnect')" /></div>
              <div class="form-group">
                <label class="form-label">{{ t('shellPanel.loginMethod') }}</label>
                <FRadioGroup v-model:value="sshAuthMode" :options="sshAuthOptions" size="small" />
              </div>
              <div v-if="sshAuthMode === 'password'" class="form-group"><label class="form-label">{{ t('common.password') }}</label><FInput v-model:value="sshPassword" type="password" show-password-on="click" :placeholder="t('shellPanel.emptyAtConnect')" /></div>
              <div v-else class="form-group">
                <label class="form-label">{{ t('shellPanel.key') }}</label>
                <div style="display: flex; gap: 6px; align-items: center; width: 100%">
                  <FSelect v-model:value="sshKeyRef" :options="keyOptions" :placeholder="t('shellPanel.selectKey')" filterable clearable style="flex: 1; min-width: 0" @focus="loadKeyList" />
                  <FButton size="small" @click="openKeyCreate">{{ t('common.create') }}</FButton>
                  <FButton size="small" @click="openKeyCopy">{{ t('shellPanel.deployToHost') }}</FButton>
                  <FButton size="small" :disabled="!sshKeyRef" @click="handleDeleteKey(sshKeyRef)">{{ t('common.delete') }}</FButton>
                </div>
              </div>
            </template>
            <template v-else-if="selectedProtocol === 'telnet'">
              <div class="form-group"><label class="form-label">{{ t('shellPanel.ipAddress') }} <span class="required">*</span></label><FInput v-model:value="telnetHost" :placeholder="t('shellPanel.ipOrDomain')" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.port') }}</label><FInputNumber v-model:value="telnetPort" :min="1" :max="65535" style="width: 100%" /></div>
              <div class="form-group"><label class="form-label">{{ t('shellPanel.account') }}</label><FInput v-model:value="telnetAccount" :placeholder="t('shellPanel.loginAccount')" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.password') }}</label><FInput v-model:value="telnetPassword" type="password" show-password-on="click" :placeholder="t('shellPanel.loginPassword')" /></div>
            </template>
            <template v-else-if="selectedProtocol === 'serial'">
              <div class="form-group">
                <label class="form-label">{{ t('shellPanel.serialDevicePath') }} <span class="required">*</span></label>
                <FSelect v-model:value="serialDevice" :options="serialPorts" :placeholder="t('shellPanel.scanningPorts')" filterable allow-create clearable :loading="scanningPorts" @focus="refreshSerialPorts" />
              </div>
              <div class="form-group"><label class="form-label">{{ t('shellPanel.baudRate') }}</label><FSelect v-model:value="serialBaud" :options="serialBaudOptions" /></div>
              <div class="form-group"><label class="form-label">{{ t('shellPanel.dataBits') }}</label><FInputNumber v-model:value="serialDataBits" :min="5" :max="8" style="width: 100%" /></div>
              <div class="form-group"><label class="form-label">{{ t('shellPanel.stopBits') }}</label><FSelect v-model:value="serialStopBits" :options="stopBitsOptions" /></div>
              <div class="form-group"><label class="form-label">{{ t('shellPanel.parity') }}</label><FSelect v-model:value="serialParity" :options="parityOptions" /></div>
            </template>
            <template v-else-if="selectedProtocol === 'http'">
              <div class="form-group"><label class="form-label">URL <span class="required">*</span></label><FInput v-model:value="httpUrl" placeholder="https://example.com" /></div>
              <div class="form-group">
                <label class="form-label">{{ t('shellPanel.browser') }}</label>
                <div style="display: flex; gap: 6px; align-items: center; width: 100%">
                  <FSelect v-model:value="httpBrowser" :options="browserOptions" :placeholder="t('shellPanel.selectBrowser')" clearable style="flex: 1; min-width: 0" @focus="loadBrowsers" />
                  <FButton size="small" @click="loadBrowsers">{{ t('shellPanel.rescan') }}</FButton>
                </div>
              </div>
              <div class="http-hint">
                {{ t('shellPanel.httpHint') }}
                <br />{{ t('shellPanel.httpHint1') }}
                <br />2. {{ t('shellPanel.httpHint2') }}
                <br />{{ t('shellPanel.httpHint3') }}
                <br />{{ t('shellPanel.httpHint4') }}
              </div>
            </template>
            <template v-else-if="selectedProtocol === 'rdp'">
              <div class="form-group"><label class="form-label">{{ t('shellPanel.ipAddress') }} <span class="required">*</span></label><FInput v-model:value="rdpHost" :placeholder="t('shellPanel.ipOrDomain')" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.port') }}</label><FInputNumber v-model:value="rdpPort" :min="1" :max="65535" style="width: 100%" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.username') }}</label><FInput v-model:value="rdpUser" :placeholder="t('shellPanel.loginAccount')" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.password') }}</label><FInput v-model:value="rdpPassword" type="password" show-password-on="click" :placeholder="t('shellPanel.loginPassword')" /></div>
              <div class="form-group">
                <label class="form-label">{{ t('shellPanel.testServer') }}</label>
                <FSelect v-model:value="rdpTestSel" :options="rdpTestServers" :placeholder="t('shellPanel.testServerPlaceholder')" filterable clearable style="width: 100%" @update:value="applyRdpTestServer" />
              </div>
            </template>
            <template v-else-if="selectedProtocol === 'vnc'">
              <div class="form-group"><label class="form-label">{{ t('shellPanel.ipAddress') }} <span class="required">*</span></label><FInput v-model:value="vncHost" :placeholder="t('shellPanel.ipOrDomain')" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.port') }}</label><FInputNumber v-model:value="vncPort" :min="1" :max="65535" style="width: 100%" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.username') }}</label><FInput v-model:value="vncUser" :placeholder="t('shellPanel.vncUserPlaceholder')" /></div>
              <div class="form-group"><label class="form-label">{{ t('common.password') }}</label><FInput v-model:value="vncPassword" type="password" show-password-on="click" :placeholder="t('shellPanel.loginPassword')" /></div>
              <div class="http-hint">{{ t('shellPanel.vncHint') }}</div>
            </template>
            <template v-else-if="selectedProtocol === 'shell'">
              <div class="form-group">
                <label class="form-label">{{ t('shellPanel.selectTerminal') }}</label>
                <div style="display: flex; gap: 6px; align-items: center; width: 100%">
                  <FSelect v-model:value="localShell" :options="localShells" :placeholder="t('shellPanel.scanningShells')" filterable clearable :loading="scanningShells" style="flex: 1; min-width: 0" @focus="refreshShells" />
                  <FButton size="small" @click="refreshShells">{{ t('shellPanel.rescan') }}</FButton>
                </div>
              </div>
              <div class="http-hint">{{ t('shellPanel.shellHint') }}</div>
            </template>
          </div>
          <div v-else-if="sessionSide === 'meta'" class="anim-fade">
            <FDescriptions
              style="max-width: 400px; margin: 0 auto"
              :items="[
                { label: t('shellPanel.createdTime'), value: sessCreated || '--' },
                { label: t('shellPanel.updatedTime'), value: sessUpdated || '--' },
                { label: t('shellPanel.protocol'), value: selectedProtocol },
              ]"
            />
          </div>
          <div v-else-if="sessionSide === 'advanced'" class="anim-fade">
            <div style="font-size: 13px; color: var(--text-color); margin-bottom: 12px; line-height: 1.6">
              {{ t('shellPanel.advancedHint') }}
            </div>
            <div class="cipher-buttons">
              <FButton size="tiny" @click="setModernCiphers">{{ t('shellPanel.modernDefault') }}</FButton>
              <FButton size="tiny" @click="setAllCiphers">{{ t('shellPanel.selectAll') }}</FButton>
              <FButton size="tiny" @click="sessAllowedCiphers = []">{{ t('common.clear') }}</FButton>
            </div>
            <div v-for="g in cipherGroups" :key="g.label" class="cipher-group" :class="g.cls">
              <div class="cipher-group-label">{{ g.label }}</div>
              <div class="cipher-grid">
                <FCheckbox
                  v-for="c in g.children"
                  :key="c"
                  :checked="sessAllowedCiphers.includes(c)"
                  class="cipher-checkbox"
                  @update:checked="(v: boolean) => toggleCipher(c, v)"
                >{{ c }}</FCheckbox>
              </div>
            </div>
          </div>
        </div>
        </FScrollbar>
      </div>
      <template #action>
        <FButton @click="showSessionDialog = false">{{ t('common.cancel') }}</FButton>
        <FButton v-if="isEditMode && (selectedProtocol === 'ssh' || selectedProtocol === 'sftp')" size="small" style="margin-right: 8px" @click="sessionSide = sessionSide === 'advanced' ? 'settings' : 'advanced'">{{ t('shellPanel.advanced') }}</FButton>
        <FButton v-if="isEditMode && (selectedProtocol === 'ssh' || selectedProtocol === 'sftp')" size="small" style="margin-right: 8px" @click="sessionSide = sessionSide === 'meta' ? 'settings' : 'meta'">{{ t('shellPanel.meta') }}</FButton>
        <FButton type="primary" @click="isEditMode ? handleUpdateSession() : handleCreateSession()">{{ isEditMode ? t('common.save') : t('common.create') }}</FButton>
      </template>
    </FModal>
    <ExportDialog v-model:show="showExport" @done="()=>{}" />
    <ImportDialog v-model:show="showImport" @done="()=>{}" />
    <KeyCreateDialog v-model:show="showKeyCreate" @created="handleKeyCreated" />
    <SshCopyDialog v-model:show="showKeyCopy" :selected-key="sshKeyRef" :host="sshHost" :port="sshPort" :user="sshUser" @done="handleKeyCopied" />

    <!-- About / help dialog -->
    <FModal v-model:show="showAbout" :title="t('shellPanel.helpTitle')" width="420px" :mask-closable="false">
      <div class="about-body">
        <div class="about-name">AceShell</div>
        <div class="about-desc">{{ t('shellPanel.aboutDesc') }}</div>
        <div class="about-version">{{ t('shellPanel.versionLabel', { ver: appVersion }) }}</div>
        <div class="about-links">
          <div class="about-item"><span class="about-label">{{ t('shellPanel.projectUrl') }}</span><a class="about-link" href="#" @click.prevent="openExternal('https://github.com/dingtongbin/AceShell')">https://github.com/dingtongbin/AceShell</a></div>
          <div class="about-item"><span class="about-label">{{ t('shellPanel.authorBlog') }}</span><a class="about-link" href="#" @click.prevent="openExternal('https://dingtongbin.cn/')">https://dingtongbin.cn/</a></div>
        </div>
      </div>
      <template #action><FButton type="primary" @click="showAbout = false">{{ t('common.confirm') }}</FButton></template>
    </FModal>

    <!-- 文件编辑器未保存关闭确认 -->
    <FModal :show="editorClosePending.length > 0" :title="t('shellPanel.unsavedTitle')" width="400px" :mask-closable="false" @update:show="(v) => { if (!v) cancelEditorClose() }">
      <div style="font-size: 14px">
        <p>{{ t('shellPanel.unsavedMsg', { file: editorClosePending[0]?.fileName }) }}</p>
        <p style="margin-top: 8px; color: var(--danger-color); font-size: 12px">{{ t('shellPanel.unsavedAsk') }}</p>
      </div>
      <template #action>
        <FButton @click="cancelEditorClose">{{ t('common.cancel') }}</FButton>
        <FButton @click="confirmEditorCloseDiscard">{{ t('shellPanel.discard') }}</FButton>
        <FButton type="primary" @click="confirmEditorCloseSave">{{ t('shellPanel.saveAndClose') }}</FButton>
      </template>
    </FModal>

    <!-- MCP 绝对危险指令拦截弹窗:命令已被拒绝执行,MCP 已自动挂起 -->
    <FModal :show="!!criticalBlock" :title="t('mcp.criticalTitle')" width="480px" :mask-closable="false" @update:show="(v) => { if (!v) criticalBlock = null }">
      <div style="font-size: 14px; line-height: 1.7">
        <p style="color: var(--danger-color); font-weight: 600">{{ t('mcp.criticalMsg') }}</p>
        <pre style="margin: 10px 0; padding: 8px 10px; background: rgba(0,0,0,0.35); border-radius: 4px; font-size: 12px; font-family: Consolas, 'Courier New', monospace; white-space: pre-wrap; word-break: break-all; max-height: 160px; overflow: auto">{{ criticalBlock?.command }}</pre>
        <p style="font-size: 12px; color: var(--text-secondary)">{{ t('mcp.criticalReason') }}: {{ criticalBlock?.reason }}</p>
        <p style="font-size: 12px; color: var(--text-secondary)">{{ t('mcp.criticalHint') }}</p>
      </div>
      <template #action>
        <FButton type="primary" @click="criticalBlock = null">{{ t('common.confirm') }}</FButton>
      </template>
    </FModal>
  </div>
</template>

<style scoped>
.shell-panel {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.shell-body {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
  position: relative;
}

.shell-sidebar {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex-shrink: 0;
  margin-right: 3px;
}

.tab-area {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

/* MCP 执行中: 主题色窄边框持久亮起 + 纯透明遮罩拦截鼠标(键盘走用户抢占通道) */
.tab-area.mcp-busy {
  outline: 2px solid var(--primary-color);
  outline-offset: -2px;
}

.mcp-tab-mask {
  position: absolute;
  inset: 0;
  z-index: 500;
  cursor: not-allowed;
}

/* MCP 持锁者指示: 两次工具调用之间也持续可见(谁在操作),不拦截鼠标 */
.mcp-lock-badge {
  position: absolute;
  top: 6px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 501;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  border-radius: 999px;
  pointer-events: none;
  font-size: 12px;
  color: var(--primary-color);
  background: color-mix(in srgb, var(--primary-color) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--primary-color) 45%, transparent);
  backdrop-filter: blur(4px);
}

.mcp-lock-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentcolor;
  animation: mcp-lock-pulse 1.6s ease-in-out infinite;
}

@keyframes mcp-lock-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
}

.resize-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 5px;
  cursor: col-resize;
  background: transparent;
  flex-shrink: 0;
  transition: background 0.15s;
  z-index: 10;
}
.resize-handle:hover,
.resize-handle:active {
  background: var(--primary-color);
}

.global-status-bar {
  height: 22px;
  min-height: 22px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 10px;
  background: var(--toolbar-bg);
  font-size: 11px;
  color: var(--icon-color);
}
.gs-left { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gs-encoding { margin-left: auto; }
.gs-cursor { flex-shrink: 0; }

.right-area {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.right-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: row;
  position: relative;
}

/* 窄窗浮层模式(宽度 < NARROW_THRESHOLD): 资源管理器悬浮于标签页之上,
   不再挤压终端区;层级 标签页 < 资源管理器(600) */
.shell-sidebar.sidebar-overlay {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 600;
  box-shadow: 2px 0 12px rgba(0, 0, 0, 0.35);
}
.resize-handle.handle-overlay { z-index: 610; }

.session-dialog {
  display: flex;
  height: 460px;
}
.session-type-list {
  width: 140px;
  flex-shrink: 0;
  border-right: 1px solid var(--border-color);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.type-item {
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
  user-select: none;
}
.type-item:hover {
  background: rgba(255, 255, 255, 0.06);
}
.type-item.active {
  background: rgba(0, 120, 212, 0.2);
}
.type-name {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-color);
}
.type-item.active .type-name {
  color: var(--primary-color);
}
.type-desc {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  margin-top: 2px;
}
.session-main {
  padding: 16px 24px;
}
.session-main :deep(fluent-text-input),
.session-main :deep(fluent-text-area),
.session-main :deep(.f-select) {
  min-height: 32px;
}
.anim-fade {
  animation: fadeIn 0.15s ease;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
.form-group {
  margin-bottom: 16px;
}
.http-hint {
  font-size: 12px;
  line-height: 1.8;
  color: var(--text-color-dim);
  background: var(--sidebar-bg, rgba(255, 255, 255, 0.03));
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 8px 10px;
  max-width: 100%;
}
.form-row {
  display: flex;
  gap: 12px;
}
.form-row .form-group {
  flex: 1;
  min-width: 0;
}
.form-label {
  display: block;
  font-size: 13px;
  margin-bottom: 6px;
  color: var(--text-color);
}
.required {
  color: var(--danger-color);
}
.cipher-buttons {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.cipher-group {
  margin-bottom: 16px;
}
.cipher-group-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.cipher-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 4px 12px;
}
.cipher-checkbox {
  padding: 4px 0;
}

.about-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 4px 0;
}
.about-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
}
.about-desc {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 2px;
}
.about-version {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}
.about-links {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
}
.about-item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 13px;
}
.about-label {
  color: var(--text-secondary);
  flex-shrink: 0;
}
.about-link {
  font-size: 13px;
  color: var(--primary-color);
  text-decoration: none;
  word-break: break-all;
}
.about-link:hover {
  text-decoration: underline;
  color: var(--primary-color);
}
</style>
