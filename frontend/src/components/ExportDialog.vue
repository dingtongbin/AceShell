<script setup lang="ts">
import { ref, watch, onMounted, defineComponent, h, computed } from 'vue'
import { ChevronForwardOutline } from '@vicons/ionicons5'
import { GetExportTree, ExportSessions } from '../../bindings/changeme/internal/services/sessionfileservice.js'
import { useI18n } from 'vue-i18n'
import FIcon from './fluent/FIcon.vue'
import FCheckbox from './fluent/FCheckbox.vue'
import FEmpty from './fluent/FEmpty.vue'
import FInput from './fluent/FInput.vue'
import FModal from './fluent/FModal.vue'
import FButton from './fluent/FButton.vue'
import FScrollbar from './fluent/FScrollbar.vue'

interface TreeNode {
  name: string; path: string; isDir: boolean
  children?: TreeNode[]; expanded?: boolean; checked?: boolean; indeterminate?: boolean
}

const props = defineProps<{ show: boolean }>()
const emit = defineEmits<{ (e: 'update:show', v: boolean): void; (e: 'done'): void }>()

const tree = ref<TreeNode[]>([])
const password = ref('')
const pwError = ref('')
const exporting = ref(false)
const { t } = useI18n()

// 口令规则:必填、8~64 位、大写/小写/数字/符号至少三类
function passwordCategories(pw: string): number {
  const flags = [false, false, false, false]
  for (const ch of pw) {
    if (ch >= 'A' && ch <= 'Z') flags[0] = true
    else if (ch >= 'a' && ch <= 'z') flags[1] = true
    else if (ch >= '0' && ch <= '9') flags[2] = true
    else flags[3] = true
  }
  return flags.filter(Boolean).length
}

const pwStrength = computed(() => {
  if (!password.value) return ''
  const n = [...password.value].length
  const cats = passwordCategories(password.value)
  if (n < 8 || n > 64) return t('exportDialog.pwLengthError')
  if (cats < 3) return t('exportDialog.pwCategoryError')
  return 'ok'
})

function validatePassword(pw: string): string | null {
  if (!pw) return t('exportDialog.pwEmptyError')
  const n = [...pw].length
  if (n < 8 || n > 64) return t('exportDialog.pwLengthError')
  if (passwordCategories(pw) < 3) return t('exportDialog.pwFullCategoryError')
  return null
}

// 递归排序：文件夹排在前，会话文件排在后；同类型内按名称排序
function sortTree(nodes: TreeNode[]) {
  nodes.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
    return a.name.localeCompare(b.name)
  })
  nodes.forEach(n => { if (n.children?.length) sortTree(n.children) })
}

async function loadTree() {
  try {
    const parsed = JSON.parse(await GetExportTree()) || []
    tree.value = parsed
    sortTree(tree.value)
  } catch { tree.value = [] }
}

function toggleExpand(n: TreeNode) { n.expanded = !n.expanded }

// 勾选状态由事件参数驱动,避免受控组件回弹;同时联动子级与父级
function setChecked(n: TreeNode, checked: boolean) {
  n.checked = checked
  n.indeterminate = false
  propagateCheck(n, checked)
  updateParentState(n)
}

function propagateCheck(n: TreeNode, checked: boolean) {
  if (n.children) n.children.forEach(c => {
    c.checked = checked; c.indeterminate = false
    propagateCheck(c, checked)
  })
}

function updateParentState(node: TreeNode) {
  function findParent(nodes: TreeNode[], target: TreeNode): TreeNode | null {
    for (const n of nodes) {
      if (n.children && n.children.includes(target)) return n
      if (n.children) {
        const found = findParent(n.children, target)
        if (found) return found
      }
    }
    return null
  }
  const p = findParent(tree.value, node)
  if (!p) return
  const allChecked = p.children?.every(c => c.checked && !c.indeterminate)
  const someChecked = p.children?.some(c => c.checked || c.indeterminate)
  p.checked = allChecked || false
  p.indeterminate = !allChecked && (someChecked || false)
  updateParentState(p)
}

function getCheckedPaths(): string[] {
  const paths: string[] = []
  function walk(nodes: TreeNode[]) {
    for (const n of nodes) {
      if (n.checked && !n.indeterminate) {
        paths.push(n.path)
        if (n.isDir) continue
      }
      if (n.children) walk(n.children)
    }
  }
  walk(tree.value)
  return paths
}

const TreeRow = defineComponent({
  props: { node: { type: Object, required: true }, depth: { type: Number, default: 0 } },
  setup(props) {
    // setup 仅执行一次且组件实例可能复用:节点引用必须每次渲染从 props 获取
    return () => {
      const n = props.node as TreeNode
      return [
        h('div', {
          class: 'tree-row',
          style: { paddingLeft: `${8 + props.depth * 20}px` },
          onClick: () => {
            // 整行点击:文件夹展开/收纳,文件勾选;checkbox 已由 span @click.stop 保护不会误折叠
            if (n.isDir) toggleExpand(n)
            else setChecked(n, !n.checked)
          }
        }, [
          n.isDir
            ? h('span', { class: 'chevron', style: { width: '14px', display: 'inline-flex' } }, [
                h(FIcon, {
                  size: 12,
                  component: ChevronForwardOutline,
                  class: ['chevron-arrow', { rotated: n.expanded }],
                  style: 'color:var(--icon-color)'
                })
              ])
            : h('span', { style: { width: '14px', display: 'inline-block' } }),
          h('span', { onClick: (e: MouseEvent) => e.stopPropagation() }, [
            h(FCheckbox, {
              checked: !!n.checked,
              indeterminate: n.indeterminate,
              'onUpdate:checked': (v: boolean) => setChecked(n, v)
            })
          ]),
          h('span', { class: 'tree-name' }, n.name)
        ]),
        ...(n.expanded && n.children && n.children.length
          ? n.children.map(c => h(TreeRow, { key: c.path, node: c, depth: props.depth + 1 }))
          : [])
      ]
    }
  }
})

async function doExport() {
  pwError.value = ''
  const paths = getCheckedPaths()
  if (paths.length === 0) { pwError.value = t('exportDialog.noSelectionError'); return }
  const err = validatePassword(password.value)
  if (err) { pwError.value = err; return }
  exporting.value = true
  try {
    await ExportSessions(paths, password.value, '', [])
    emit('update:show', false)
    emit('done')
  } catch (e: any) { pwError.value = e.message || t('exportDialog.exportFailed') }
  exporting.value = false
}

onMounted(() => { loadTree() })
watch(() => props.show, (val) => { if (val) { password.value = ''; pwError.value = ''; loadTree() } })
</script>

<template>
  <FModal :show="props.show" :title="t('exportDialog.title')" width="720px" :closable="false" :mask-closable="false" @update:show="emit('update:show', $event)">
    <div class="export-body">
      <div class="export-left">
        <div class="export-left-title">{{ t('exportDialog.leftTitle') }}</div>
        <FScrollbar style="height: 320px" class="export-scroller">
          <div class="tree">
            <div v-if="tree.length===0" style="padding:20px;text-align:center"><FEmpty :description="t('exportDialog.noSessions')" size="small" /></div>
            <TreeRow v-for="n in tree" :key="n.path" :node="n" :depth="0" />
          </div>
        </FScrollbar>
      </div>
      <div class="export-right">
        <div class="form-group">
          <label class="form-label">{{ t('exportDialog.passwordLabel') }} <span style="color:var(--danger-color)">*</span>{{ t('exportDialog.passwordHint') }}</label>
          <FInput v-model:value="password" type="password" show-password-on="click" :placeholder="t('exportDialog.passwordPlaceholder')" />
        </div>
        <div class="right-hint">
          <span v-if="pwError" style="color:var(--danger-color);font-size:12px">{{ pwError }}</span>
          <span v-else-if="pwStrength && pwStrength !== 'ok'" style="color:var(--warning-color);font-size:12px">{{ pwStrength }}</span>
          <span v-else-if="pwStrength === 'ok'" style="color:var(--success-color);font-size:12px">{{ t('exportDialog.strengthOk') }}</span>
          <span v-else style="color:var(--icon-color);font-size:12px">{{ t('exportDialog.strengthHint') }}</span>
        </div>
        <div class="right-actions">
          <FButton @click="emit('update:show',false)">{{ t('common.cancel') }}</FButton>
          <FButton type="primary" :loading="exporting" @click="doExport">{{ t('exportDialog.confirmExport') }}</FButton>
        </div>
      </div>
    </div>
  </FModal>
</template>

<style scoped>
.export-body { display: flex; gap: 16px; min-height: 340px; }
.export-left {
  flex: 1; min-width: 0; border: 1px solid var(--border-color);
  border-radius: 6px; background: var(--card-bg); overflow: hidden;
}
.export-left-title { font-size: 12px; color: var(--icon-color); padding: 6px 10px; border-bottom: 1px solid var(--border-color); }
.tree { padding: 4px 0; }
.tree-row { display:flex;align-items:center;gap:4px;height:26px;cursor:pointer;padding:0 4px;user-select:none }
.tree-row:hover { background:rgba(255,255,255,0.03) }
.chevron { width: 14px; display: inline-flex; flex-shrink: 0; }
.tree-name { font-size:13px;color:var(--text-color);overflow:hidden;text-overflow:ellipsis;white-space:nowrap }
.rotated { transform:rotate(90deg) }
/* h() 渲染的 FIcon 不注入 scopeId,需用 :deep 匹配其内部元素 */
:deep(.rotated) { transform: rotate(90deg); }
:deep(.chevron-arrow) { transition: transform 0.15s ease; }
.export-right { width: 260px; flex-shrink: 0; display: flex; flex-direction: column; }
.form-group { margin-top: 0; }
.form-label { display:block;font-size:13px;margin-bottom:6px;color:var(--text-color) }
.right-hint { flex: 1; min-height: 18px; margin-top: 10px; }
.right-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }
</style>
