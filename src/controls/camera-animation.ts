import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

/**
 * 缓动函数：easeInOutCubic
 * @param t - 进度值 (0-1)
 * @returns 缓动后的值 (0-1)
 */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
}

/**
 * 相机动画到目标位置
 * @param camera - Three.js 相机
 * @param controls - OrbitControls 实例
 * @param targetPosition - 目标相机位置
 * @param targetLookAt - 目标观察点
 * @param duration - 动画时长（毫秒）
 * @param onUpdate - 每帧回调（可选，用于应用约束等）
 * @param onComplete - 完成回调（可选）
 */
export function animateCameraTo(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  targetPosition: THREE.Vector3,
  targetLookAt: THREE.Vector3,
  duration: number = 800,
  onUpdate?: (camera: THREE.PerspectiveCamera, controls: OrbitControls) => void,
  onComplete?: () => void,
) {
  const startPosition = camera.position.clone()
  const startLookAt = controls.target.clone()
  const startTime = performance.now()

  function animate() {
    const elapsed = performance.now() - startTime
    const progress = Math.min(elapsed / duration, 1)

    // 使用 easeInOutCubic 缓动函数
    const eased = easeInOutCubic(progress)

    // 插值相机位置和 target
    camera.position.lerpVectors(startPosition, targetPosition, eased)
    controls.target.lerpVectors(startLookAt, targetLookAt, eased)

    // 调用更新回调（例如应用空间约束）
    if (onUpdate) {
      onUpdate(camera, controls)
    }

    controls.update()

    if (progress < 1) {
      requestAnimationFrame(animate)
    } else if (onComplete) {
      onComplete()
    }
  }

  animate()
}
