<template>
  <div class="f-scrollbar">
    <slot />
  </div>
</template>

<style>
.f-scrollbar {
  overflow: auto;
  min-height: 0;
  scrollbar-width: thin !important;
  scrollbar-color: var(--colorNeutralStroke1, #666) transparent;
}
.f-scrollbar::-webkit-scrollbar {
  display: block !important;
  width: 8px;
  height: 8px;
}
.f-scrollbar::-webkit-scrollbar-thumb {
  background: var(--colorNeutralStroke1, #666);
  border-radius: 4px;
}
.f-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
</style>
