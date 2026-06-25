import * as THREE from 'three'

/**
 * 室内场景空间边界配置
 */
export interface RoomBounds {
  x: { min: number; max: number }
  y: { min: number; max: number }
  z: { min: number; max: number }
}

/**
 * 约束 target 在室内空间范围内
 * @param target - 要约束的目标位置
 * @param bounds - 房间边界
 * @param wallThickness - 墙体厚度
 * @param enabled - 是否启用约束（例如：只在内部场景时启用）
 * @returns 约束后的目标位置
 */
export function constrainTargetToRoom(
  target: THREE.Vector3,
  bounds: RoomBounds,
  wallThickness: number = 0.12,
  enabled: boolean = true,
): THREE.Vector3 {
  // 如果未启用约束，直接返回
  if (!enabled) {
    return target
  }

  const constrained = target.clone()

  // 约束在房间边界内，留出墙体厚度
  constrained.x = Math.max(
    bounds.x.min + wallThickness,
    Math.min(bounds.x.max - wallThickness, constrained.x),
  )

  // 不能低于地面，不能高于天花板
  constrained.y = Math.max(bounds.y.min, Math.min(bounds.y.max, constrained.y))

  // 约束在前后墙之间，后墙留出墙体厚度
  constrained.z = Math.max(
    bounds.z.min + wallThickness,
    Math.min(bounds.z.max, constrained.z),
  )

  return constrained
}
