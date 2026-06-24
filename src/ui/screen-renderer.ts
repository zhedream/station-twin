import * as THREE from 'three'
import type { GasAnalyzerScreenData } from '../types/device'

// DOM 纹理挂载点
let domTextureMount: HTMLElement | null = null
let renderer: THREE.WebGLRenderer | null = null

/**
 * 初始化屏幕渲染器
 */
export function initScreenRenderer(mount: HTMLElement, webglRenderer: THREE.WebGLRenderer) {
  domTextureMount = mount
  renderer = webglRenderer
}

/**
 * 获取 DOM 纹理挂载点
 */
export function getDomTextureMount() {
  return domTextureMount
}

/**
 * 获取渲染器
 */
export function getRenderer() {
  return renderer
}

// 注意：createGasAnalyzerScreenTexture 和 createGasAnalyzerScreenPanel
// 这两个复杂函数暂时保留在 App.vue 中，待后续重构
// 这里只提供初始化和访问器函数
