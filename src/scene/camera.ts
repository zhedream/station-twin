import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export type ViewMode = 'outside' | 'inside'

export interface CameraView {
  position: [number, number, number]
  target: [number, number, number]
}

// 相机视图预设
export const defaultCameraViews: Record<ViewMode, CameraView> = {
  outside: {
    position: [8, 6, 10],
    target: [0, 1, 0],
  },
  inside: {
    position: [0, 1.4, 1.2],
    target: [0, 1.2, -0.5],
  },
}

/**
 * 保存当前相机视图
 */
export function saveCurrentCameraView(
  mode: ViewMode,
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  cameraViews: Record<ViewMode, CameraView>,
) {
  cameraViews[mode] = {
    position: camera.position.toArray() as [number, number, number],
    target: controls.target.toArray() as [number, number, number],
  }
}

/**
 * 应用相机视图
 */
export function applyCameraView(
  mode: ViewMode,
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  cameraViews: Record<ViewMode, CameraView>,
) {
  const cameraView = cameraViews[mode]
  camera.position.set(...cameraView.position)
  controls.target.set(...cameraView.target)
  controls.update()
}
