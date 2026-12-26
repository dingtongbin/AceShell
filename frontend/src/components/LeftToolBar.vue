<script setup lang="ts">
import FIcon from './fluent/FIcon.vue'
import FTooltip from './fluent/FTooltip.vue'
import {
  FolderOutline,
  FolderOpenOutline,
  ExtensionPuzzleOutline,
  SettingsOutline,
} from '@vicons/ionicons5'
import { useI18n } from 'vue-i18n'
import type { PluginToolbarView } from '../composables/usePluginBridge'

const { t } = useI18n()

defineProps<{
  showSession: boolean
  /** 插件管理面板是否打开 */
  showPlugins: boolean
  /** 已启用插件注册的侧栏视图(运行中插件) */
  pluginViews: PluginToolbarView[]
  /** 当前激活的插件视图标识 pluginID:viewID(null=未激活) */
  activePluginView: string | null
  /** 当前激活标签页的协议(声明了 viewClickRpc 的插件: 图标高亮跟随工具标签页) */
  activeTabProtocol: string | null
}>()

const emit = defineEmits<{
  (e: 'toggle-session'): void
  (e: 'toggle-plugins'): void
  (e: 'open-settings'): void
  (e: 'toggle-plugin-view', view: PluginToolbarView): void
}>()
</script>

<template>
  <div class="left-tool-bar">
    <div class="ltb-top">
      <FTooltip placement="right" trigger="hover" :delay="300">
        <template #trigger>
          <div class="ltb-item" :class="{ active: showSession }" @click="emit('toggle-session')">
            <FIcon :size="24" :component="showSession ? FolderOpenOutline : FolderOutline" />
          </div>
        </template>
        {{ t('common.explorer') }}
      </FTooltip>
      <!-- 插件管理器(VSCode 扩展视图风格) -->
      <FTooltip placement="right" trigger="hover" :delay="300">
        <template #trigger>
          <div class="ltb-item" :class="{ active: showPlugins }" @click="emit('toggle-plugins')">
            <FIcon :size="24" :component="ExtensionPuzzleOutline" />
          </div>
        </template>
        {{ t('plugins.managerTitle') }}
      </FTooltip>
      <!-- 插件注册的侧栏视图图标(像 VSCode 活动栏);
           声明了 viewClickRpc 的插件点击打开/定位工具标签页, 图标高亮跟随标签页激活态 -->
      <FTooltip v-for="view in pluginViews" :key="view.pluginID + ':' + view.viewID" placement="right" trigger="hover" :delay="300">
        <template #trigger>
          <div class="ltb-item"
            :class="{ active: activePluginView === view.pluginID + ':' + view.viewID || activeTabProtocol === view.pluginID }"
            @click="emit('toggle-plugin-view', view)">
            <img class="ltb-plugin-icon" :src="view.icon" alt="" />
          </div>
        </template>
        {{ view.title }}
      </FTooltip>
    </div>
    <div class="ltb-bottom">
      <FTooltip placement="right" trigger="hover" :delay="300">
        <template #trigger>
          <div class="ltb-item" @click="emit('open-settings')">
            <FIcon :size="24" :component="SettingsOutline" />
          </div>
        </template>
        {{ t('common.settings') }}
      </FTooltip>
    </div>
  </div>
</template>

<style scoped>
.left-tool-bar {
  width: 44px;
  height: 100%;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  background: var(--toolbar-bg);
  user-select: none;
}

.ltb-top,
.ltb-bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-height: 0;
}

/* 插件图标多时纵向滚动 */
.ltb-top {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
}
.ltb-top::-webkit-scrollbar {
  display: none;
}

.ltb-item {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  color: var(--text-color);
  opacity: 0.75;
  cursor: pointer;
  transition: background 0.15s, opacity 0.15s, color 0.2s;
}

.ltb-item:hover {
  background: rgba(255, 255, 255, 0.06);
  opacity: 1;
}

.ltb-item.active {
  color: var(--primary-color);
  opacity: 1;
}

.ltb-plugin-icon {
  width: 22px;
  height: 22px;
  object-fit: contain;
  pointer-events: none;
}
</style>
