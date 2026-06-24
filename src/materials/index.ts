import * as THREE from 'three'

/**
 * 创建标准材质
 * @param color 颜色
 * @param roughness 粗糙度，默认 0.92（哑光，避免过曝）
 * @returns MeshStandardMaterial
 */
export function createMaterial(color: number, roughness = 0.92) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.05,
  })
}

/**
 * 创建立方体
 * @param name 名称
 * @param size 尺寸 [宽, 高, 深]
 * @param position 位置 [x, y, z]
 * @param color 颜色
 * @returns Mesh
 */
export function createBox(
  name: string,
  size: [number, number, number],
  position: [number, number, number],
  color: number,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), createMaterial(color))
  mesh.name = name
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}
