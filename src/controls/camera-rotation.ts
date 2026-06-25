import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

/**
 * 环绕旋转相机（类似鼠标左键拖拽）
 * @param camera - Three.js 相机
 * @param controls - OrbitControls 实例
 * @param azimuthDelta - 水平旋转角度（弧度，正值向右）
 * @param polarDelta - 垂直旋转角度（弧度，正值向下）
 */
export function rotateCamera(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  azimuthDelta: number,
  polarDelta: number,
) {
  // 获取相机到 target 的向量
  const offset = new THREE.Vector3()
  offset.copy(camera.position).sub(controls.target)

  // 计算当前的球坐标
  const spherical = new THREE.Spherical()
  spherical.setFromVector3(offset)

  // 应用旋转增量
  spherical.theta -= azimuthDelta // 水平角度（azimuth）
  spherical.phi -= polarDelta // 垂直角度（polar）

  // 限制垂直角度（与 OrbitControls 的 maxPolarAngle 一致）
  spherical.phi = Math.max(0.01, Math.min(controls.maxPolarAngle, spherical.phi))

  // 转换回笛卡尔坐标
  offset.setFromSpherical(spherical)

  // 更新相机位置
  camera.position.copy(controls.target).add(offset)
  controls.update()
}
