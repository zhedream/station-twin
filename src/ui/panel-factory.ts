import * as THREE from 'three'

/**
 * 创建平面面板（无描边）
 * @param name 名称
 * @param size 尺寸 [宽, 高]
 * @param position 位置 [x, y, z]
 * @param color 颜色
 * @returns Mesh
 */
export function createFlatPanel(
  name: string,
  size: [number, number],
  position: [number, number, number],
  color: number,
) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(...size),
    new THREE.MeshBasicMaterial({ color }),
  )
  mesh.name = name
  mesh.position.set(...position)
  return mesh
}

/**
 * 创建带描边的面板（用于抽屉门等需要边框的元素）
 * @param name 名称
 * @param size 尺寸 [宽, 高]
 * @param position 位置 [x, y, z]
 * @param color 面板颜色
 * @param borderColor 边框颜色
 * @param borderWidth 边框宽度
 * @returns Group
 */
export function createPanelWithBorder(
  name: string,
  size: [number, number],
  position: [number, number, number],
  color: number,
  borderColor = 0x8a9199,
  borderWidth = 0.006,
) {
  const group = new THREE.Group()
  group.name = name

  // 主面板
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(...size),
    new THREE.MeshBasicMaterial({ color }),
  )
  panel.name = `${name}-panel`
  group.add(panel)

  // 四条边框
  const [width, height] = size
  const halfW = width / 2
  const halfH = height / 2
  const borderMaterial = new THREE.MeshBasicMaterial({ color: borderColor })

  // 上边框
  const topBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(width, borderWidth),
    borderMaterial,
  )
  topBorder.position.set(0, halfH, 0.0001)
  group.add(topBorder)

  // 下边框
  const bottomBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(width, borderWidth),
    borderMaterial,
  )
  bottomBorder.position.set(0, -halfH, 0.0001)
  group.add(bottomBorder)

  // 左边框
  const leftBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(borderWidth, height),
    borderMaterial,
  )
  leftBorder.position.set(-halfW, 0, 0.0001)
  group.add(leftBorder)

  // 右边框
  const rightBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(borderWidth, height),
    borderMaterial,
  )
  rightBorder.position.set(halfW, 0, 0.0001)
  group.add(rightBorder)

  group.position.set(...position)
  return group
}
