<script setup lang="ts">
export interface FDescriptionItem {
  label: string
  value?: string | number | null
}

defineProps<{
  items: FDescriptionItem[]
}>()
</script>

<template>
  <div class="f-descriptions">
    <div v-for="(item, idx) in items" :key="idx" class="f-descriptions-row">
      <fluent-text class="f-descriptions-label" size="200">{{ item.label }}</fluent-text>
      <fluent-text class="f-descriptions-value" size="300">{{ item.value ?? '--' }}</fluent-text>
    </div>
  </div>
</template>

<style scoped>
.f-descriptions {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--colorNeutralStroke2, var(--border-color));
  border-radius: var(--borderRadiusMedium, 4px);
  overflow: hidden;
  font-family: var(--fontFamilyBase, inherit);
}
.f-descriptions-row {
  display: flex;
  align-items: stretch;
  border-bottom: 1px solid var(--colorNeutralStroke2, var(--border-color));
}
.f-descriptions-row:last-child {
  border-bottom: none;
}
.f-descriptions-label {
  flex: 0 0 104px;
  padding: 6px 10px;
  background: var(--colorNeutralBackground2, var(--sidebar-bg));
  color: var(--colorNeutralForeground2, var(--icon-color));
  border-right: 1px solid var(--colorNeutralStroke2, var(--border-color));
  word-break: break-word;
}
.f-descriptions-value {
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  color: var(--colorNeutralForeground1, var(--text-color));
  word-break: break-all;
}
</style>
