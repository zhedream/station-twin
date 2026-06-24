/**
 * 纹理相关工具函数
 */

export interface GasAnalyzerTextureMetrics {
  logicalWidth: number
  logicalHeight: number
  canvasWidth: number
  canvasHeight: number
  dpr: number
}

export interface GasAnalyzerScreenTypography {
  paddingX: number
  paddingY: number
  headerGap: number
  footerGap: number
  rowGap: number
  nameColumnWidth: number
  valueGap: number
  statusFont: number
  nameFont: number
  valueFont: number
  unitFont: number
}

// 纹理分辨率：每世界单位对应的像素数
const GAS_ANALYZER_TEXTURE_PIXELS_PER_UNIT = 1024

/**
 * 获取纹理设备像素比
 */
export function getTextureDevicePixelRatio() {
  return Math.min(window.devicePixelRatio || 1, 2)
}

/**
 * 获取气体分析仪纹理尺寸参数
 * 逻辑尺寸 × DPR → 物理 canvas，保证 Retina 下纹理足够 sharp
 */
export function getGasAnalyzerTextureMetrics(
  worldWidth: number,
  worldHeight: number,
): GasAnalyzerTextureMetrics {
  const dpr = getTextureDevicePixelRatio()
  const logicalWidth = Math.round(worldWidth * GAS_ANALYZER_TEXTURE_PIXELS_PER_UNIT)
  const logicalHeight = Math.round(worldHeight * GAS_ANALYZER_TEXTURE_PIXELS_PER_UNIT)

  return {
    logicalWidth,
    logicalHeight,
    canvasWidth: logicalWidth * dpr,
    canvasHeight: logicalHeight * dpr,
    dpr,
  }
}

/**
 * 获取气体分析仪屏幕排版参数
 * 字号按面板逻辑高度比例自动计算（对齐 air-collect ScreenCard 的视觉占比）
 * 不随 DPR 二次放大——DPR 只提高纹理像素密度
 */
export function getGasAnalyzerScreenTypography(
  logicalWidth: number,
  logicalHeight: number,
  layout: 'single' | 'nox',
): GasAnalyzerScreenTypography {
  if (layout === 'nox') {
    return {
      paddingX: Math.round(logicalWidth * 0.06),
      paddingY: Math.round(logicalHeight * 0.04),
      headerGap: Math.round(logicalHeight * 0.03),
      footerGap: 0,
      rowGap: Math.round(logicalHeight * 0.018),
      nameColumnWidth: Math.round(logicalWidth * 0.16),
      valueGap: Math.round(logicalWidth * 0.03),
      statusFont: Math.round(logicalHeight * 0.11),
      nameFont: Math.round(logicalHeight * 0.1),
      valueFont: Math.round(logicalHeight * 0.13),
      unitFont: Math.round(logicalHeight * 0.085),
    }
  }

  return {
    paddingX: Math.round(logicalWidth * 0.06),
    paddingY: Math.round(logicalHeight * 0.05),
    headerGap: Math.round(logicalHeight * 0.03),
    footerGap: Math.round(logicalHeight * 0.03),
    rowGap: 0,
    nameColumnWidth: Math.round(logicalWidth * 0.2),
    valueGap: Math.round(logicalWidth * 0.03),
    statusFont: Math.round(logicalHeight * 0.16),
    nameFont: Math.round(logicalHeight * 0.2),
    valueFont: Math.round(logicalHeight * 0.28),
    unitFont: Math.round(logicalHeight * 0.14),
  }
}

/**
 * 创建带 DPR 的 Canvas
 */
export function createCanvasWithDpr(metrics: GasAnalyzerTextureMetrics) {
  const canvas = document.createElement('canvas')
  canvas.width = metrics.canvasWidth
  canvas.height = metrics.canvasHeight
  return canvas
}
