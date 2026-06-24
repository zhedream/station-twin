/**
 * 布局计算工具函数
 */

// 设备铭牌布局参数
export const deviceNameplateLayout = {
  panelSize: [0.64, 0.11] as [number, number],
  maxTextWidthRatio: 0.9,
  startFontSizeRatio: 0.55,
  minFontSizeRatio: 0.4,
}

// 分析仪主体布局参数
export const analyzerBodyLayout = {
  bodyCenterY: 0.82,
  bodyHalfHeight: 1.48 / 2,
  screenMarginTop: 0.016,
  screenMarginBottom: 0.036,
  panelGap: 0.028,
  panelWidth: 0.56,
  singleHeightRatio: 0.21,
  noxHeightRatio: 0.31,
  chassisGap: 0.024,
  chassisSectionGap: 0.024,
  chassisPanelWidth: 0.64,
}

// 分析仪主体布局指标类型
export interface AnalyzerBodyLayoutMetrics {
  screenAreaTop: number
  screenAreaBottom: number
  panelWidth: number
  panelGap: number
  singlePanelHeight: number
  noxPanelHeight: number
}

/**
 * 获取分析仪主体布局指标
 * @param headerY 铭牌Y坐标
 * @returns 布局指标
 */
export function getAnalyzerBodyLayoutMetrics(headerY: number): AnalyzerBodyLayoutMetrics {
  const bodyBottom = analyzerBodyLayout.bodyCenterY - analyzerBodyLayout.bodyHalfHeight
  const headerBottom = headerY - deviceNameplateLayout.panelSize[1] / 2
  const screenAreaTop = headerBottom - analyzerBodyLayout.screenMarginTop
  const screenAreaBottom = bodyBottom + analyzerBodyLayout.screenMarginBottom
  const availableHeight = screenAreaTop - screenAreaBottom
  const gapTotal = analyzerBodyLayout.panelGap * 3
  const contentHeight = availableHeight - gapTotal
  const heightRatioSum =
    analyzerBodyLayout.singleHeightRatio * 3 + analyzerBodyLayout.noxHeightRatio
  const singlePanelHeight =
    (contentHeight * analyzerBodyLayout.singleHeightRatio) / heightRatioSum
  const noxPanelHeight = (contentHeight * analyzerBodyLayout.noxHeightRatio) / heightRatioSum

  return {
    screenAreaTop,
    screenAreaBottom,
    panelWidth: analyzerBodyLayout.panelWidth,
    panelGap: analyzerBodyLayout.panelGap,
    singlePanelHeight,
    noxPanelHeight,
  }
}

/**
 * 计算堆叠区域的各部分中心点
 * @param areaTop 区域顶部Y坐标
 * @param areaBottom 区域底部Y坐标
 * @param sectionCount 分段数量
 * @param sectionGap 分段间隙
 * @returns 高度和中心点数组
 */
export function getStackedSectionCenters(
  areaTop: number,
  areaBottom: number,
  sectionCount: number,
  sectionGap: number,
) {
  const gapTotal = sectionGap * (sectionCount - 1)
  const sectionHeight = (areaTop - areaBottom - gapTotal) / sectionCount
  const centers: number[] = []
  let nextTop = areaTop

  for (let index = 0; index < sectionCount; index++) {
    centers.push(nextTop - sectionHeight / 2)
    nextTop -= sectionHeight + sectionGap
  }

  return { sectionHeight, centers }
}
