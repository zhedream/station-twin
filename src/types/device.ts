// 设备信息类型
export interface DeviceInfo {
  name: string
  status: string
  temperature: string
}

// 设备ID类型
export type DeviceId =
  | 'air-conditioner-1'
  | 'air-conditioner-2'
  | 'gas-leak-screen'
  | 'temperature-humidity-screen'
  | 'exhaust-fan'
  | 'gas-analyzer'
  | 'other-analyzer'
  | 'particle-analyzer'
  | 'quality-control-unit'
  | 'gas-cylinders'
  | 'ups'
  | 'voltage-stabilizer'
  | 'mains-power-monitor'
  | 'sampling-manifold'
  | 'security-camera-1'
  | 'security-camera-2'
  | 'roof-camera-1'
  | 'roof-camera-2'
  | 'ceiling-light-1'
  | 'ceiling-light-2'
  | 'smoke-detector-1'
  | 'smoke-detector-2'
  | 'sound-light-alarm'
  | 'access-control'

// 气体分析仪屏幕布局类型
export type GasAnalyzerScreenLayout = 'single' | 'nox'

// 气体分析仪屏幕行数据
export interface GasAnalyzerScreenRow {
  name: string
  value: string
  unit: string
}

// 气体分析仪屏幕数据
export interface GasAnalyzerScreenData {
  status: string
  layout: GasAnalyzerScreenLayout
  name?: string
  value?: string
  unit?: string
  rows?: GasAnalyzerScreenRow[]
}

// 设备信息映射
export type DeviceInfoMap = Record<DeviceId, DeviceInfo>
