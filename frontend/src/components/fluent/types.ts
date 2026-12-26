import type { Component } from 'vue'

/** Fluent menu item descriptor shared by FMenu / FContextMenu. */
export interface FMenuItem {
  key: string
  label?: string
  icon?: Component
  type?: 'divider'
  disabled?: boolean
  checked?: boolean
}

/** Fluent select option descriptor. */
export interface FSelectOption {
  label: string
  value: string | number
  disabled?: boolean
}
