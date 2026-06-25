import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

/**
 * 键盘控制配置
 */
export interface KeyboardControlOptions {
  /** 平移步长（米） */
  panStep: number
  /** 旋转速度（弧度） */
  rotateSpeed: number
}

/**
 * 创建键盘事件处理器
 * @param controls - OrbitControls 实例
 * @param rotateFn - 相机旋转函数
 * @param constrainFn - 空间约束函数
 * @param options - 控制选项
 * @returns 键盘事件处理函数
 */
export function createKeyboardHandler(
  controls: OrbitControls,
  rotateFn: (azimuthDelta: number, polarDelta: number) => void,
  constrainFn: (target: THREE.Vector3) => THREE.Vector3,
  options: KeyboardControlOptions,
): (event: KeyboardEvent) => void {
  const { panStep, rotateSpeed } = options

  return (event: KeyboardEvent) => {
    // 如果在输入框中，不处理键盘事件
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return
    }

    let moved = false
    let rotated = false

    switch (event.key.toLowerCase()) {
      case 'w': // 向前（-z 方向）
        controls.target.z -= panStep
        moved = true
        break
      case 's': // 向后（+z 方向）
        controls.target.z += panStep
        moved = true
        break
      case 'a': // 向左（-x 方向）
        controls.target.x -= panStep
        moved = true
        break
      case 'd': // 向右（+x 方向）
        controls.target.x += panStep
        moved = true
        break
      case 'q': // 向下（-y 方向）
        controls.target.y -= panStep
        moved = true
        break
      case 'e': // 向上（+y 方向）
        controls.target.y += panStep
        moved = true
        break
      case 'arrowleft': // 方向键左：水平旋转（逆时针）
        rotateFn(-rotateSpeed, 0)
        rotated = true
        break
      case 'arrowright': // 方向键右：水平旋转（顺时针）
        rotateFn(rotateSpeed, 0)
        rotated = true
        break
      case 'arrowup': // 方向键上：垂直旋转（向上看）
        rotateFn(0, -rotateSpeed)
        rotated = true
        break
      case 'arrowdown': // 方向键下：垂直旋转（向下看）
        rotateFn(0, rotateSpeed)
        rotated = true
        break
    }

    if (moved) {
      event.preventDefault()
      // 应用空间约束
      const constrainedTarget = constrainFn(controls.target)
      controls.target.copy(constrainedTarget)
      controls.update()
    }

    if (rotated) {
      event.preventDefault()
    }
  }
}
