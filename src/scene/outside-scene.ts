import * as THREE from 'three'
import { createBox } from '../materials'

/**
 * 外部场景对象
 */
export interface OutsideSceneObjects {
  station: THREE.Group
  ground: THREE.Mesh
  path: THREE.Mesh
  backgroundColor: THREE.Color
}

/**
 * 创建外部场景的所有对象
 * @returns 外部场景对象集合
 */
export function createOutsideSceneObjects(): OutsideSceneObjects {
  const backgroundColor = new THREE.Color(0xd9ecff)

  // 地面
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshStandardMaterial({ color: 0xaeb9aa, roughness: 0.9 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true

  // 站房
  const station = new THREE.Group()
  station.name = 'station'
  station.userData.kind = 'station'

  const body = createBox('station-body', [7.8, 2.8, 3.8], [0, 1.4, 0], 0xe7eaec)
  const roof = createBox('station-roof', [8.4, 0.35, 4.4], [0, 2.98, 0], 0x76808c)
  const door = createBox('station-door', [1, 1.8, 0.06], [0, 0.9, 1.94], 0x5f6d7b)
  const step = createBox('station-step', [1.4, 0.18, 0.7], [0, 0.09, 2.35], 0xb8c0c7)

  station.add(body, roof, door, step)
  station.traverse((object) => {
    object.userData.kind = 'station'
  })

  // 路径
  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 4),
    new THREE.MeshStandardMaterial({ color: 0xc6c9c4, roughness: 0.85 }),
  )
  path.rotation.x = -Math.PI / 2
  path.position.set(0, 0.01, 4)

  return { station, ground, path, backgroundColor }
}
