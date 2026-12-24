/**
 * 720x1560 竖屏逻辑坐标系与抖音小站安全区规范
 * 避让区：顶部 140px、底部 220px、右侧 110px
 * 交互热区：所有按钮不小于 88x88 逻辑像素
 */

export const LOGICAL_WIDTH = 720;
export const LOGICAL_HEIGHT = 1560;

export const SAFE_AREA = {
  top: 140,
  bottom: 220,
  right: 110,
  left: 32,
  minX: 32,
  maxX: LOGICAL_WIDTH - 110, // 610
  minY: 140,
  maxY: LOGICAL_HEIGHT - 220, // 1340
  width: LOGICAL_WIDTH - 110 - 32, // 578
  height: LOGICAL_HEIGHT - 220 - 140, // 1200
} as const;

export const MIN_HIT_SIZE = 88;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  cssWidth: number;
  cssHeight: number;
}

/** 固定界面布局热区（全部严格落在安全区内且 >= 88x88） */
export const UI_RECTS = {
  // 顶部安全区左侧工具栏（完全避开顶部 140px 与右侧 110px）
  muteButton: { x: 32, y: 148, w: 88, h: 88 } as Rect,
  galleryButton: { x: 132, y: 148, w: 168, h: 88 } as Rect,
  chapterBadge: { x: 312, y: 162, w: 294, h: 60 } as Rect,

  // 角色核心动态演出主舞台（高度 640+，叠加顶部视觉氛围占屏 60% 以上）
  stageCenter: { x: 324, y: 550 },

  // 对话气泡与 3 秒紧迫倒计时条
  dialogueBox: { x: 32, y: 848, w: 574, h: 158 } as Rect,
  timerBar: { x: 36, y: 1020, w: 566, h: 34 } as Rect,

  // 剧情抉择两大号按钮（居中偏下，严格避开底 220px 和右 110px）
  choiceButtons: [
    { x: 36, y: 1074, w: 566, h: 112 } as Rect,
    { x: 36, y: 1206, w: 566, h: 112 } as Rect,
  ] as readonly [Rect, Rect],

  // 结局结算卡片与底部双按钮
  endingCard: { x: 34, y: 696, w: 570, h: 374 } as Rect,
  endingReplayButton: { x: 36, y: 1094, w: 566, h: 104 } as Rect,
  endingGalleryButton: { x: 36, y: 1214, w: 566, h: 100 } as Rect,

  // 图鉴顶部返回与 5 张结局卡片与底部重玩按钮
  galleryBackButton: { x: 32, y: 148, w: 136, h: 88 } as Rect,
  galleryCards: [
    { x: 36, y: 266, w: 566, h: 166 } as Rect,
    { x: 36, y: 450, w: 566, h: 166 } as Rect,
    { x: 36, y: 634, w: 566, h: 166 } as Rect,
    { x: 36, y: 818, w: 566, h: 166 } as Rect,
    { x: 36, y: 1002, w: 566, h: 166 } as Rect,
  ] as readonly Rect[],
  galleryStartButton: { x: 36, y: 1210, w: 566, h: 104 } as Rect,
} as const;

export function computeViewportTransform(cssWidth: number, cssHeight: number): ViewportTransform {
  const safeW = Math.max(1, cssWidth);
  const safeH = Math.max(1, cssHeight);
  const scale = Math.min(safeW / LOGICAL_WIDTH, safeH / LOGICAL_HEIGHT);
  const offsetX = (safeW - LOGICAL_WIDTH * scale) * 0.5;
  const offsetY = (safeH - LOGICAL_HEIGHT * scale) * 0.5;
  return { scale, offsetX, offsetY, cssWidth: safeW, cssHeight: safeH };
}

export function clientToLogical(
  clientX: number,
  clientY: number,
  canvasRect: { left: number; top: number; width: number; height: number },
  transform: ViewportTransform,
): { x: number; y: number } {
  const localX = clientX - canvasRect.left;
  const localY = clientY - canvasRect.top;
  return {
    x: (localX - transform.offsetX) / transform.scale,
    y: (localY - transform.offsetY) / transform.scale,
  };
}

export function hitTestRect(px: number, py: number, rect: Rect): boolean {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function isRectWithinSafeArea(rect: Rect): boolean {
  return (
    rect.x >= SAFE_AREA.minX &&
    rect.x + rect.w <= SAFE_AREA.maxX &&
    rect.y >= SAFE_AREA.minY &&
    rect.y + rect.h <= SAFE_AREA.maxY
  );
}

export function meetsMinHitTarget(rect: Rect): boolean {
  return rect.w >= MIN_HIT_SIZE && rect.h >= MIN_HIT_SIZE;
}
