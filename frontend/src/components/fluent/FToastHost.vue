<script setup lang="ts">
import { useToasts } from '../../composables/useMessage'

const { toasts, dismissToast } = useToasts()
</script>

<template>
  <div class="f-toast-host">
    <fluent-message-bar
      v-for="t in toasts"
      :key="t.id"
      class="f-toast"
      :intent="t.level"
      layout="singleline"
      shape="rounded"
      @click="dismissToast(t.id)"
    >
      {{ t.message }}
    </fluent-message-bar>
  </div>
</template>

<style scoped>
.f-toast-host {
  position: fixed;
  top: 44px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000001;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  width: min(460px, 90vw);
  pointer-events: none;
}
.f-toast {
  pointer-events: auto;
  box-shadow: var(--shadow16, 0 6px 20px rgba(0, 0, 0, 0.35));
  cursor: pointer;
}
</style>
