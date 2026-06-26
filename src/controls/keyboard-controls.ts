import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

/**
 * 键盘控制配置
 */
export interface KeyboardControlOptions {
  /** 平移速度（米/秒） */
  panSpeed: number
  /** 旋转速度（弧度/秒） */
  rotateSpeed: number
}

/**
 * 键盘控制状态
 */
interface KeyboardState {
  forward: boolean
  backward: boolean
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  rotateLeft: boolean
  rotateRight: boolean
  rotateUp: boolean
  rotateDown: boolean
}

/**
 * 创建键盘控制系统
 * @param camera - 相机实例
 * @param controls - OrbitControls 实例
 * @param rotateFn - 相机旋转函数
 * @param constrainFn - 空间约束函数
 * @param options - 控制选项
 * @returns 包含事件处理器和更新函数的对象
 */
export function createKeyboardControls(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  rotateFn: (azimuthDelta: number, polarDelta: number) => void,
  constrainFn: (target: THREE.Vector3) => THREE.Vector3,
  options: KeyboardControlOptions,
) {
  const { panSpeed, rotateSpeed } = options

  // 键盘状态
  const keyState: KeyboardState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
    rotateLeft: false,
    rotateRight: false,
    rotateUp: false,
    rotateDown: false,
  }

  // 上一帧时间戳
  let lastTime = performance.now()

  /**
   * 键盘按下事件处理
   */
  function onKeyDown(event: KeyboardEvent): void {
    // 如果在输入框中，不处理键盘事件
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return
    }

    let handled = false

    switch (event.key.toLowerCase()) {
      case 'w':
        keyState.forward = true
        handled = true
        break
      case 's':
        keyState.backward = true
        handled = true
        break
      case 'a':
        keyState.left = true
        handled = true
        break
      case 'd':
        keyState.right = true
        handled = true
        break
      case 'r': // R 键：上升
      case ' ': // Space 键：上升
        keyState.up = true
        handled = true
        break
      case 'f': // F 键：下降
        keyState.down = true
        handled = true
        break
      case 'shift': // Shift 键：下降
        keyState.down = true
        handled = true
        break
      case 'arrowleft':
        keyState.rotateLeft = true
        handled = true
        break
      case 'arrowright':
        keyState.rotateRight = true
        handled = true
        break
      case 'arrowup':
        keyState.rotateUp = true
        handled = true
        break
      case 'arrowdown':
        keyState.rotateDown = true
        handled = true
        break
    }

    if (handled) {
      event.preventDefault()
    }
  }

  /**
   * 键盘释放事件处理
   */
  function onKeyUp(event: KeyboardEvent): void {
    let handled = false

    switch (event.key.toLowerCase()) {
      case 'w':
        keyState.forward = false
        handled = true
        break
      case 's':
        keyState.backward = false
        handled = true
        break
      case 'a':
        keyState.left = false
        handled = true
        break
      case 'd':
        keyState.right = false
        handled = true
        break
      case 'r': // R 键：上升
      case ' ': // Space 键：上升
        keyState.up = false
        handled = true
        break
      case 'f': // F 键：下降
        keyState.down = false
        handled = true
        break
      case 'shift': // Shift 键：下降
        keyState.down = false
        handled = true
        break
      case 'arrowleft':
        keyState.rotateLeft = false
        handled = true
        break
      case 'arrowright':
        keyState.rotateRight = false
        handled = true
        break
      case 'arrowup':
        keyState.rotateUp = false
        handled = true
        break
      case 'arrowdown':
        keyState.rotateDown = false
        handled = true
        break
    }

    if (handled) {
      event.preventDefault()
    }
  }

  /**
   * 更新函数 - 在动画循环中调用
   * @param currentTime - 当前时间戳（毫秒）
   */
  function update(currentTime: number): void {
    // 计算时间增量（秒）
    const deltaTime = (currentTime - lastTime) / 1000
    lastTime = currentTime

    // 处理平移（WASD/RF/Space/Shift）
    if (
      keyState.forward ||
      keyState.backward ||
      keyState.left ||
      keyState.right ||
      keyState.up ||
      keyState.down
    ) {
      // 计算本帧移动距离
      const moveDistance = panSpeed * deltaTime

      // 计算移动向量（世界坐标系）
      const moveVector = new THREE.Vector3()

      // 前后移动（沿相机朝向投影到 XZ 平面）
      if (keyState.forward || keyState.backward) {
        const forward = new THREE.Vector3()
        camera.getWorldDirection(forward)
        // 投影到 XZ 平面并归一化
        forward.y = 0
        forward.normalize()
        if (keyState.forward) {
          moveVector.add(forward.multiplyScalar(moveDistance))
        }
        if (keyState.backward) {
          moveVector.add(forward.multiplyScalar(-moveDistance))
        }
      }

      // 左右移动（沿相机右向量投影到 XZ 平面）
      if (keyState.left || keyState.right) {
        const right = new THREE.Vector3()
        // 获取相机的右向量（相机的 x 轴）
        right.setFromMatrixColumn(camera.matrix, 0)
        // 投影到 XZ 平面并归一化
        right.y = 0
        right.normalize()
        if (keyState.right) {
          moveVector.add(right.multiplyScalar(moveDistance))
        }
        if (keyState.left) {
          moveVector.add(right.multiplyScalar(-moveDistance))
        }
      }

      // 上下移动（世界 Y 轴）
      if (keyState.up) {
        moveVector.y += moveDistance
      }
      if (keyState.down) {
        moveVector.y -= moveDistance
      }

      // 同步移动 target 和 camera
      controls.target.add(moveVector)
      camera.position.add(moveVector)

      // 应用空间约束
      const constrainedTarget = constrainFn(controls.target)
      const targetDelta = constrainedTarget.clone().sub(controls.target)
      controls.target.copy(constrainedTarget)
      camera.position.add(targetDelta)

      controls.update()
    }

    // 处理旋转（方向键）
    if (
      keyState.rotateLeft ||
      keyState.rotateRight ||
      keyState.rotateUp ||
      keyState.rotateDown
    ) {
      let azimuthDelta = 0
      let polarDelta = 0

      if (keyState.rotateLeft) {
        azimuthDelta -= rotateSpeed * deltaTime
      }
      if (keyState.rotateRight) {
        azimuthDelta += rotateSpeed * deltaTime
      }
      if (keyState.rotateUp) {
        polarDelta -= rotateSpeed * deltaTime
      }
      if (keyState.rotateDown) {
        polarDelta += rotateSpeed * deltaTime
      }

      rotateFn(azimuthDelta, polarDelta)
    }
  }

  return {
    onKeyDown,
    onKeyUp,
    update,
  }
}

/**
 * 创建键盘事件处理器（兼容旧版 API）
 * @deprecated 使用 createKeyboardControls 代替
 */
export function createKeyboardHandler(
  controls: OrbitControls,
  rotateFn: (azimuthDelta: number, polarDelta: number) => void,
  constrainFn: (target: THREE.Vector3) => THREE.Vector3,
  options: { panStep: number; rotateSpeed: number },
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
      case 'r': // R 键：向上（+y 方向）
      case ' ': // Space 键：向上（+y 方向）
        controls.target.y += panStep
        moved = true
        break
      case 'f': // F 键：向下（-y 方向）
        controls.target.y -= panStep
        moved = true
        break
      case 'shift': // Shift 键：向下（-y 方向）
        controls.target.y -= panStep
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





