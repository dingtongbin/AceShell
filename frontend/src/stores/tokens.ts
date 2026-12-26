// 设计令牌单一来源: 全应用唯一允许定义颜色的地方。
// 应用壳层使用 buildCssVars 生成的 CSS 变量; Fluent UI 组件使用 buildFluentTheme
// 派生的 Fluent Design Tokens(通过 setTheme 注入)。
import { webDarkTheme, webLightTheme } from '@fluentui/tokens'

/** 默认强调色(Fluent 蓝)。 */
export const DEFAULT_ACCENT = '#0078d4'

/** 预设强调色(外观页选择器用)。 */
export const ACCENT_PRESETS: Array<{ label: string; value: string }> = [
  { label: '蓝', value: '#0078d4' },
  { label: '靛', value: '#4f6bed' },
  { label: '紫', value: '#7c3aed' },
  { label: '青', value: '#00897b' },
  { label: '绿', value: '#0f9d58' },
  { label: '橙', value: '#d97a1a' },
  { label: '赭', value: '#c94f4f' },
  { label: '灰', value: '#5a6570' },
]

// ==================== 颜色工具 ====================

/** hex → [r,g,b]。 */
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)]
}

function clamp(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(n => clamp(n).toString(16).padStart(2, '0')).join('')
}

/** 向黑色收缩(factor=0.75 即保留 75% 亮度)。 */
function shade(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex)
  return rgbToHex(r * factor, g * factor, b * factor)
}

/** 向白色提亮(ratio 为白色的混合比例)。 */
function tint(hex: string, ratio: number): string {
  const [r, g, b] = hexToRgb(hex)
  return rgbToHex(r + (255 - r) * ratio, g + (255 - g) * ratio, b + (255 - b) * ratio)
}

// ==================== 语义色 ====================

/** 语义状态色(深/浅各一套,收编散落的红橙绿硬编码)。 */
export const SEMANTIC = {
  dark: { success: '#3fb950', warning: '#e2a03f', danger: '#e45858', info: '#4fc3ff' },
  light: { success: '#1a7f37', warning: '#b45309', danger: '#d13438', info: '#0b6aaf' },
} as const

// ==================== Fluent 主题 ====================

export type FluentThemeTokens = Record<string, string | number>

/**
 * 基于官方 webLightTheme / webDarkTheme 派生主题:
 * - 强调色覆盖品牌族 token;
 * - 中性表面/文字/描边对齐应用既有灰阶,保证壳层与 Fluent 组件观感统一。
 */
export function buildFluentTheme(isDark: boolean, accent: string): FluentThemeTokens {
  const base = (isDark ? webDarkTheme : webLightTheme) as FluentThemeTokens
  const hover = tint(accent, 0.12)
  const pressed = shade(accent, 0.85)
  const selected = shade(accent, 0.92)
  const brand = accent
  const fg = isDark
    ? { fg1: '#e8e8e8', fg2: '#d2d2d2', fg3: '#a8a8a8', fg4: '#909090', disabled: '#7e7e7e' }
    : { fg1: '#1a1a1a', fg2: '#333333', fg3: '#595959', fg4: '#737373', disabled: '#9a9a9a' }
  const surfaces = isDark
    ? {
        bg1: '#252526', bg1Hover: '#333333', bg1Pressed: '#3c3c3c', bg1Selected: '#3a3a3a',
        bg2: '#2b2b2b', bg2Hover: '#333333', bg2Pressed: '#3a3a3a',
        bg3: '#303030', bg3Hover: '#3a3a3a', bg3Pressed: '#444444',
        bg4: '#3c3c3c', bg5: '#333333', bg6: '#2d2d2d', bgDisabled: '#3a3a3a',
        stroke1: '#3c3c3c', stroke1Hover: '#4a4a4a', stroke1Pressed: '#555555',
        stroke2: '#333333', stroke3: '#2d2d2d',
        strokeAccessible: '#6e6e6e', strokeAccessibleHover: '#888888', strokeAccessiblePressed: '#9a9a9a',
        strokeDisabled: '#3a3a3a', overlay: 'rgba(0,0,0,0.5)',
        subtleHover: 'rgba(255,255,255,0.06)', subtlePressed: 'rgba(255,255,255,0.10)', subtleSelected: 'rgba(255,255,255,0.08)',
      }
    : {
        bg1: '#ffffff', bg1Hover: '#f5f5f5', bg1Pressed: '#ebebeb', bg1Selected: '#e8f2fb',
        bg2: '#f7f7f7', bg2Hover: '#efefef', bg2Pressed: '#e6e6e6',
        bg3: '#efefef', bg3Hover: '#e6e6e6', bg3Pressed: '#dddddd',
        bg4: '#e1e1e1', bg5: '#d9d9d9', bg6: '#f0f0f0', bgDisabled: '#f5f5f5',
        stroke1: '#d0d0d0', stroke1Hover: '#b8b8b8', stroke1Pressed: '#a0a0a0',
        stroke2: '#e0e0e0', stroke3: '#eeeeee',
        strokeAccessible: '#888888', strokeAccessibleHover: '#666666', strokeAccessiblePressed: '#555555',
        strokeDisabled: '#e0e0e0', overlay: 'rgba(0,0,0,0.3)',
        subtleHover: 'rgba(0,0,0,0.04)', subtlePressed: 'rgba(0,0,0,0.08)', subtleSelected: 'rgba(0,0,0,0.06)',
      }
  return {
    ...base,
    // Brand / compound brand tokens
    colorBrandBackground: brand,
    colorBrandBackgroundHover: hover,
    colorBrandBackgroundPressed: pressed,
    colorBrandBackgroundSelected: selected,
    colorBrandBackground2: isDark ? shade(accent, 0.35) : tint(accent, 0.86),
    colorBrandBackground2Hover: isDark ? shade(accent, 0.45) : tint(accent, 0.78),
    colorBrandBackground2Pressed: isDark ? shade(accent, 0.3) : tint(accent, 0.7),
    colorCompoundBrandBackground: brand,
    colorCompoundBrandBackgroundHover: hover,
    colorCompoundBrandBackgroundPressed: pressed,
    colorCompoundBrandForeground1: brand,
    colorCompoundBrandForeground1Hover: hover,
    colorCompoundBrandForeground1Pressed: pressed,
    colorCompoundBrandStroke: brand,
    colorCompoundBrandStrokeHover: hover,
    colorCompoundBrandStrokePressed: pressed,
    colorBrandForeground1: brand,
    colorBrandForeground2: hover,
    colorBrandForeground2Hover: hover,
    colorBrandForeground2Pressed: pressed,
    colorBrandForegroundLink: brand,
    colorBrandForegroundLinkHover: hover,
    colorBrandForegroundLinkPressed: pressed,
    colorBrandForegroundLinkSelected: selected,
    colorBrandStroke1: brand,
    colorBrandStroke2: isDark ? shade(accent, 0.55) : tint(accent, 0.55),
    colorBrandStroke2Hover: hover,
    colorBrandStroke2Pressed: pressed,
    colorNeutralForeground2BrandHover: brand,
    colorNeutralForeground2BrandPressed: pressed,
    colorNeutralForeground2BrandSelected: selected,
    colorNeutralForeground3BrandHover: brand,
    colorNeutralForeground3BrandPressed: pressed,
    colorNeutralForeground3BrandSelected: selected,
    // Neutral foreground tokens
    colorNeutralForeground1: fg.fg1,
    colorNeutralForeground1Hover: isDark ? '#ffffff' : '#000000',
    colorNeutralForeground1Pressed: isDark ? '#d8d8d8' : '#000000',
    colorNeutralForeground1Selected: isDark ? '#ffffff' : '#000000',
    colorNeutralForeground2: fg.fg2,
    colorNeutralForeground2Hover: isDark ? '#f2f2f2' : '#1a1a1a',
    colorNeutralForeground2Pressed: isDark ? '#ffffff' : '#000000',
    colorNeutralForeground2Selected: isDark ? '#f2f2f2' : '#1a1a1a',
    colorNeutralForeground3: fg.fg3,
    colorNeutralForeground3Hover: isDark ? '#cccccc' : '#333333',
    colorNeutralForeground3Pressed: isDark ? '#e0e0e0' : '#1a1a1a',
    colorNeutralForeground3Selected: isDark ? '#cccccc' : '#333333',
    colorNeutralForeground4: fg.fg4,
    colorNeutralForegroundDisabled: fg.disabled,
    colorNeutralForegroundOnBrand: '#ffffff',
    // Neutral surfaces
    colorNeutralBackground1: surfaces.bg1,
    colorNeutralBackground1Hover: surfaces.bg1Hover,
    colorNeutralBackground1Pressed: surfaces.bg1Pressed,
    colorNeutralBackground1Selected: surfaces.bg1Selected,
    colorNeutralBackground2: surfaces.bg2,
    colorNeutralBackground2Hover: surfaces.bg2Hover,
    colorNeutralBackground2Pressed: surfaces.bg2Pressed,
    colorNeutralBackground3: surfaces.bg3,
    colorNeutralBackground3Hover: surfaces.bg3Hover,
    colorNeutralBackground3Pressed: surfaces.bg3Pressed,
    colorNeutralBackground4: surfaces.bg4,
    colorNeutralBackground5: surfaces.bg5,
    colorNeutralBackground6: surfaces.bg6,
    colorNeutralBackgroundDisabled: surfaces.bgDisabled,
    colorSubtleBackgroundHover: surfaces.subtleHover,
    colorSubtleBackgroundPressed: surfaces.subtlePressed,
    colorSubtleBackgroundSelected: surfaces.subtleSelected,
    colorSubtleBackgroundLightAlphaHover: surfaces.subtleHover,
    colorSubtleBackgroundLightAlphaPressed: surfaces.subtlePressed,
    colorSubtleBackgroundLightAlphaSelected: surfaces.subtleSelected,
    // Neutral strokes
    colorNeutralStroke1: surfaces.stroke1,
    colorNeutralStroke1Hover: surfaces.stroke1Hover,
    colorNeutralStroke1Pressed: surfaces.stroke1Pressed,
    colorNeutralStroke1Selected: brand,
    colorNeutralStroke2: surfaces.stroke2,
    colorNeutralStroke3: surfaces.stroke3,
    colorNeutralStrokeAccessible: surfaces.strokeAccessible,
    colorNeutralStrokeAccessibleHover: surfaces.strokeAccessibleHover,
    colorNeutralStrokeAccessiblePressed: surfaces.strokeAccessiblePressed,
    colorNeutralStrokeAccessibleSelected: brand,
    colorNeutralStrokeDisabled: surfaces.strokeDisabled,
    colorBackgroundOverlay: surfaces.overlay,
  }
}

// ==================== CSS 变量 ====================

/**
 * 协议身份色: 各连接协议的固定标识色(会话树/标签页/日志),深浅同值、
 * 不随强调色变化——统一为强调色会丢失协议可辨识度,故保留多彩但收敛到这里。
 */
const PROTO_COLORS: Record<string, string> = {
  '--proto-ssh': '#4ec9b0',
  '--proto-telnet': '#569cd6',
  '--proto-shell': '#dcdcaa',
  '--proto-default': '#6e9fc7',
}

/**
 * 计算 global CSS 变量(挂到 documentElement)。
 * a 为面板不透明度(0.3~1,来自外观设置),仅影响历史上有透明度的表面。
 */
export function buildCssVars(isDark: boolean, a: number, accent: string): Record<string, string> {
  const base: Record<string, string> = isDark
    ? {
        '--sidebar-bg': `rgba(32,32,32,${a})`,
        '--sidebar-shadow': '#3c3c3c',
        '--body-bg': `rgba(38,38,38,${a})`,
        '--text-color': '#e6e6e6',
        '--text-color-2': '#cccccc',
        '--text-color-3': '#a8a8a8',
        '--text-secondary': '#c2c2c2',
        '--text-color-dim': '#a8a8a8',
        '--icon-color': '#a8a8a8',
        '--icon-hover': '#f0f0f0',
        '--toolbar-bg': `rgba(52,52,52,${a})`,
        '--card-bg': `rgba(44,44,44,${a})`,
        '--panel-bg': '#252526',
        '--border-color': '#3c3c3c',
        '--active-color': '#ffffff',
        '--hover-bg': 'rgba(255,255,255,0.07)',
        '--close-hover-bg': 'rgba(255,255,255,0.12)',
        '--tab-active-bg': `rgba(22,22,22,${a})`,
        '--tab-inactive-bg': `rgba(62,62,62,${a})`,
        '--tab-hover-bg': `rgba(78,78,78,${a})`,
        '--term-bg': `rgba(22,22,22,${a})`,
        '--primary-color': accent,
        '--primary-hover': tint(accent, 0.12),
        '--primary-pressed': shade(accent, 0.85),
        '--on-primary': '#ffffff',
        '--success-color': SEMANTIC.dark.success,
        '--warning-color': SEMANTIC.dark.warning,
        '--danger-color': SEMANTIC.dark.danger,
        '--info-color': SEMANTIC.dark.info,
      }
    : {
        '--sidebar-bg': '#efefef',
        '--sidebar-shadow': '#d9d9d9',
        '--body-bg': '#f7f7f7',
        '--text-color': '#1a1a1a',
        '--text-color-2': '#3d3d3d',
        '--text-color-3': '#5c5c5c',
        '--text-secondary': '#4a4a4a',
        '--text-color-dim': '#5c5c5c',
        '--icon-color': '#666666',
        '--icon-hover': '#333333',
        '--toolbar-bg': '#e1e1e1',
        '--card-bg': '#ffffff',
        '--panel-bg': '#ffffff',
        '--border-color': '#e0e0e0',
        '--active-color': '#000000',
        '--hover-bg': 'rgba(0,0,0,0.05)',
        '--close-hover-bg': 'rgba(0,0,0,0.08)',
        '--tab-active-bg': '#ffffff',
        '--tab-inactive-bg': '#e2e2e2',
        '--tab-hover-bg': '#d4d4d4',
        '--term-bg': `rgba(245,245,245,${a})`,
        '--primary-color': shade(accent, 0.75),
        '--primary-hover': accent,
        '--primary-pressed': shade(accent, 0.6),
        '--on-primary': '#ffffff',
        '--success-color': SEMANTIC.light.success,
        '--warning-color': SEMANTIC.light.warning,
        '--danger-color': SEMANTIC.light.danger,
        '--info-color': SEMANTIC.light.info,
      }
  return { ...base, ...PROTO_COLORS }
}
