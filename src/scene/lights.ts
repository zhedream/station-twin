import * as THREE from 'three'

/**
 * 添加场景光照
 * 室内明亮光照配置：
 * - 环境光（纯白）：模拟室内均匀光照
 * - 方向光：模拟主光源（顶灯）
 */
export function addLights(scene: THREE.Scene) {
  // 环境光 - 提高强度，使用纯白色，模拟室内明亮光照
  const ambient = new THREE.HemisphereLight(0xffffff, 0xffffff, 2.0)
  scene.add(ambient)

  // 方向光(主光源) - 提高强度
  const sun = new THREE.DirectionalLight(0xffffff, 1.8)
  sun.position.set(3, 6, 5) // 调整角度，减少顶部过曝
  sun.castShadow = true
  scene.add(sun)
}
