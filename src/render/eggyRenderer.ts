/**
 * 蛋仔惊魂夜全屏 Canvas 2D 程序化渲染器
 * 独立封装：背景场景、圆滚滚蛋仔角色与表情、Q弹果冻动画、道具、粒子池、对话气泡、倒计时条、抉择按钮与结局图鉴。
 * 零外链图片/字体依赖，离线可流畅运行。
 */

import {
  ENDING_LIST,
  type BackdropTheme,
  type ChoiceOption,
  type EggyCharacterId,
  type EggyExpression,
  type EggyProp,
  type EndingConfig,
  type StageActor,
} from '../data/story';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, UI_RECTS, type Rect } from '../engine/layout';

const FONT_FAMILY =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Heiti SC", sans-serif';

const OUTLINE_COLOR = '#241630';

export type BurstType = 'sparks' | 'fish' | 'hearts' | 'shadow' | 'gold' | 'stars';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'star' | 'heart' | 'diamond' | 'fish';
  rotation: number;
  vRot: number;
  gravity: number;
}

const MAX_PARTICLES = 110;

export class ParticlePool {
  private readonly items: Particle[];
  private cursor = 0;

  constructor() {
    this.items = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      alpha: 0,
      life: 0,
      maxLife: 1,
      color: '#FFD83B',
      shape: 'circle',
      rotation: 0,
      vRot: 0,
      gravity: 0,
    }));
  }

  public clear(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
  }

  public burst(x: number, y: number, style: BurstType, count = 24): void {
    const paletteMap: Record<BurstType, string[]> = {
      sparks: ['#FFE066', '#38BDF8', '#FFFFFF', '#FFB800'],
      fish: ['#7DD3FC', '#FFE066', '#FF6B6B', '#FFFFFF'],
      hearts: ['#FF85B3', '#FFB8D2', '#FDE047', '#FFFFFF'],
      shadow: ['#A855F7', '#EC4899', '#4C1D95', '#E9D5FF'],
      gold: ['#FDE047', '#F59E0B', '#FFF7AE', '#FFFFFF'],
      stars: ['#38BDF8', '#FDE047', '#C084FC', '#FFFFFF'],
    };
    const shapeMap: Record<BurstType, Particle['shape'][]> = {
      sparks: ['star', 'circle', 'diamond'],
      fish: ['fish', 'star', 'circle'],
      hearts: ['heart', 'star', 'circle'],
      shadow: ['diamond', 'circle', 'star'],
      gold: ['star', 'diamond', 'circle'],
      stars: ['star', 'circle'],
    };

    const colors = paletteMap[style];
    const shapes = shapeMap[style];

    for (let i = 0; i < count; i++) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.items.length;

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const speed = 130 + Math.random() * 340;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 44;
      p.y = y + (Math.random() - 0.5) * 44;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 90;
      p.size = style === 'fish' && i % 4 === 0 ? 18 + Math.random() * 8 : 7 + Math.random() * 11;
      p.alpha = 1;
      p.life = 0;
      p.maxLife = 0.65 + Math.random() * 0.55;
      p.color = colors[i % colors.length];
      p.shape = shapes[i % shapes.length];
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 7;
      p.gravity = style === 'hearts' || style === 'shadow' ? -60 : 340;
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.rotation += p.vRot * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active || p.alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'diamond') {
        const s = p.size * 0.7;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.7, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.7, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'star') {
        drawFourPointStar(ctx, 0, 0, p.size * 0.9, p.size * 0.34);
        ctx.fill();
      } else if (p.shape === 'heart') {
        drawMiniHeart(ctx, 0, 0, p.size * 0.75);
        ctx.fill();
      } else if (p.shape === 'fish') {
        drawMiniSaltedFishIcon(ctx, p.size);
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawMiniHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.45);
  ctx.bezierCurveTo(x - s * 1.1, y - s * 0.2, x - s * 0.65, y - s * 1.05, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.65, y - s * 1.05, x + s * 1.1, y - s * 0.2, x, y + s * 0.45);
  ctx.closePath();
}

function drawMiniSaltedFishIcon(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = '#BAE6FD';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.85, size * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.72, 0);
  ctx.lineTo(-size * 1.15, -size * 0.36);
  ctx.lineTo(-size * 1.15, size * 0.36);
  ctx.closePath();
  ctx.fillStyle = '#38BDF8';
  ctx.fill();
  ctx.stroke();
}

/** CJK 兼容自动换行 */
export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const lines: string[] = [];
  let current = '';

  for (const ch of Array.from(text)) {
    if (ch === '\n') {
      lines.push(current);
      current = '';
      continue;
    }
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines - 1) {
        // 最后一行继续拼接
      }
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    const last = trimmed[maxLines - 1];
    trimmed[maxLines - 1] = last.length > 1 ? `${last.slice(0, -1)}…` : '…';
    return trimmed;
  }
  return lines;
}

const staticBackdropCache = new Map<BackdropTheme, HTMLCanvasElement>();

function getStaticBackdropCanvas(theme: BackdropTheme): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = staticBackdropCache.get(theme);
  if (cached) return cached;

  const offscreen = document.createElement('canvas');
  offscreen.width = LOGICAL_WIDTH;
  offscreen.height = LOGICAL_HEIGHT;
  const octx = offscreen.getContext('2d');
  if (!octx) return null;

  drawStaticBackdropLayers(octx, theme);
  staticBackdropCache.set(theme, offscreen);
  return offscreen;
}

function drawStaticBackdropLayers(ctx: CanvasRenderingContext2D, theme: BackdropTheme): void {
  const w = LOGICAL_WIDTH;
  const h = LOGICAL_HEIGHT;

  // 天空与底色渐变
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  switch (theme) {
    case 'ending_dawn':
    case 'gate':
      skyGrad.addColorStop(0, '#1D1846');
      skyGrad.addColorStop(0.38, '#5B2B6E');
      skyGrad.addColorStop(0.66, '#EC6A6B');
      skyGrad.addColorStop(0.84, '#FFB661');
      skyGrad.addColorStop(1, '#221433');
      break;
    case 'ending_gold':
    case 'vault':
      skyGrad.addColorStop(0, '#1A1136');
      skyGrad.addColorStop(0.42, '#4A2B18');
      skyGrad.addColorStop(0.7, '#B46914');
      skyGrad.addColorStop(1, '#1A0F28');
      break;
    case 'ending_warm':
    case 'secret':
      skyGrad.addColorStop(0, '#17153B');
      skyGrad.addColorStop(0.45, '#3B286B');
      skyGrad.addColorStop(0.75, '#783F8E');
      skyGrad.addColorStop(1, '#1B1130');
      break;
    case 'ending_fish':
    case 'arena':
      skyGrad.addColorStop(0, '#140F33');
      skyGrad.addColorStop(0.45, '#3A195C');
      skyGrad.addColorStop(0.76, '#6E1E4F');
      skyGrad.addColorStop(1, '#140B24');
      break;
    case 'ending_dark':
    case 'clocktower':
      skyGrad.addColorStop(0, '#0D071B');
      skyGrad.addColorStop(0.45, '#2A104B');
      skyGrad.addColorStop(0.76, '#4B1248');
      skyGrad.addColorStop(1, '#090512');
      break;
    default:
      skyGrad.addColorStop(0, '#100A28');
      skyGrad.addColorStop(0.42, '#24144D');
      skyGrad.addColorStop(0.72, '#3A1D66');
      skyGrad.addColorStop(1, '#120A24');
      break;
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // 月亮 / 旭日 / 圣坛静态光晕
  if (theme === 'ending_dawn' || theme === 'gate') {
    const sunY = theme === 'ending_dawn' ? 420 : 540;
    const sunGrad = ctx.createRadialGradient(340, sunY, 18, 340, sunY, 280);
    sunGrad.addColorStop(0, 'rgba(255, 248, 198, 0.95)');
    sunGrad.addColorStop(0.35, 'rgba(255, 179, 92, 0.55)');
    sunGrad.addColorStop(1, 'rgba(255, 120, 90, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, sunY - 300, w, 580);
  } else if (theme === 'ending_gold' || theme === 'vault') {
    const gGrad = ctx.createRadialGradient(330, 440, 20, 330, 440, 330);
    gGrad.addColorStop(0, 'rgba(255, 244, 166, 0.65)');
    gGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.26)');
    gGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, 80, w, 740);
  } else {
    // 满月置于右侧氛围区，避开顶部章节标签文字
    const moonX = 592;
    const moonY = 236;
    const halo = ctx.createRadialGradient(moonX, moonY, 34, moonX, moonY, 155);
    halo.addColorStop(0, 'rgba(255, 245, 204, 0.44)');
    halo.addColorStop(0.5, 'rgba(167, 139, 250, 0.16)');
    halo.addColorStop(1, 'rgba(167, 139, 250, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 155, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme === 'clocktower' || theme === 'ending_dark' ? '#F472B6' : '#FFF7D6';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 50, 0, Math.PI * 2);
    ctx.fill();
  }

  // 舞台透视地面（y = 725 往下）
  const floorGrad = ctx.createLinearGradient(0, 720, 0, h);
  if (theme === 'ending_dawn') {
    floorGrad.addColorStop(0, '#4B285C');
    floorGrad.addColorStop(0.45, '#2A183D');
    floorGrad.addColorStop(1, '#140C22');
  } else if (theme === 'ending_gold' || theme === 'vault') {
    floorGrad.addColorStop(0, '#5A3418');
    floorGrad.addColorStop(0.4, '#2A1812');
    floorGrad.addColorStop(1, '#140A1E');
  } else {
    floorGrad.addColorStop(0, '#2C1A52');
    floorGrad.addColorStop(0.38, '#1B1035');
    floorGrad.addColorStop(1, '#0D071B');
  }
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 725, w, h - 725);

  // 游乐园透视走廊地砖线
  ctx.strokeStyle = 'rgba(255, 214, 153, 0.13)';
  ctx.lineWidth = 2;
  const vanishX = 330;
  const horizonY = 725;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(vanishX + i * 32, horizonY);
    ctx.lineTo(vanishX + i * 195, h);
    ctx.stroke();
  }
  for (let row = 0; row < 6; row++) {
    const t = row / 6;
    const y = horizonY + t * t * 480 + 24;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // 舞台聚光灯地面光晕
  const spotColor =
    theme === 'ending_gold' || theme === 'vault'
      ? 'rgba(253, 224, 71, 0.28)'
      : theme === 'ending_fish' || theme === 'arena'
        ? 'rgba(251, 113, 133, 0.25)'
        : theme === 'ending_warm'
          ? 'rgba(244, 114, 182, 0.24)'
          : 'rgba(139, 92, 246, 0.26)';
  const spotGrad = ctx.createRadialGradient(320, 770, 20, 320, 770, 290);
  spotGrad.addColorStop(0, spotColor);
  spotGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.ellipse(320, 770, 300, 96, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** 1. 绘制午夜惊魂游乐园多主题场景背景（静态底图缓存 + 动态灯效/建筑） */
export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  theme: BackdropTheme,
  time: number,
): void {
  const cached = getStaticBackdropCanvas(theme);
  if (cached) {
    ctx.drawImage(cached, 0, 0);
  } else {
    drawStaticBackdropLayers(ctx, theme);
  }

  // 星空闪烁层
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 197 + 41) % (LOGICAL_WIDTH - 40)) + 20;
    const sy = ((i * 113 + 29) % 520) + 18;
    const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * (1.8 + (i % 4) * 0.6) + i));
    ctx.globalAlpha = twinkle * 0.75;
    ctx.fillStyle = i % 5 === 0 ? '#FFE680' : '#E0E7FF';
    const r = i % 6 === 0 ? 3.2 : 1.9;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 旭日 / 金蛋旋转光束
  if (theme === 'ending_dawn' || theme === 'gate' || theme === 'ending_gold' || theme === 'vault') {
    ctx.save();
    const cx = theme === 'ending_gold' || theme === 'vault' ? 330 : 340;
    const cy = theme === 'ending_dawn' ? 420 : theme === 'gate' ? 540 : 440;
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.12);
    ctx.fillStyle =
      theme === 'ending_gold' || theme === 'vault'
        ? 'rgba(253, 224, 71, 0.11)'
        : 'rgba(255, 232, 160, 0.09)';
    for (let i = 0; i < 10; i++) {
      ctx.rotate((Math.PI * 2) / 10);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-24, -440);
      ctx.lineTo(24, -440);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 主题特定建筑元素
  drawThemeArchitecture(ctx, theme, time);

  // 轻盈飘动雾气层
  ctx.save();
  ctx.fillStyle =
    theme === 'ending_dawn' ? 'rgba(255, 220, 170, 0.09)' : 'rgba(167, 139, 250, 0.08)';
  for (let i = 0; i < 2; i++) {
    const drift = Math.sin(time * (0.5 + i * 0.2) + i * 2.1) * 46;
    ctx.beginPath();
    ctx.ellipse(260 + i * 190 + drift, 745 + i * 18, 210, 44, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawThemeArchitecture(
  ctx: CanvasRenderingContext2D,
  theme: BackdropTheme,
  time: number,
): void {
  ctx.save();

  // 远景游乐园剪影（摩天轮与尖顶城堡）
  if (
    theme === 'corridor' ||
    theme === 'alley' ||
    theme === 'gate' ||
    theme === 'ending_dawn' ||
    theme === 'ending_dark'
  ) {
    // 远景发光摩天轮
    const fx = 166;
    const fy = 365;
    const fr = 128;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, fr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, fr * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    const rot = time * 0.18;
    for (let i = 0; i < 12; i++) {
      const a = rot + (i * Math.PI * 2) / 12;
      const gx = Math.cos(a) * fr;
      const gy = Math.sin(a) * fr;
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(gx, gy);
      ctx.stroke();

      // 发光小轿厢灯
      ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#38BDF8';
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(gx, gy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // 支架
    ctx.strokeStyle = 'rgba(30, 17, 64, 0.85)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-64, 360);
    ctx.lineTo(0, 0);
    ctx.lineTo(64, 360);
    ctx.stroke();
    ctx.restore();

    // 游乐园尖顶塔楼剪影
    ctx.fillStyle = 'rgba(20, 11, 44, 0.82)';
    ctx.beginPath();
    ctx.moveTo(410, 730);
    ctx.lineTo(410, 440);
    ctx.lineTo(458, 340);
    ctx.lineTo(506, 440);
    ctx.lineTo(506, 730);
    ctx.closePath();
    ctx.fill();

    // 拱形游乐园走廊框架
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.35)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(340, 560, 290, Math.PI, 0);
    ctx.stroke();

    // 顶部暖黄彩灯串（避开正中视觉，营造电影景深）
    drawFairyStringLights(ctx, 20, 152, 680, 196, time);
  } else if (theme === 'ferris') {
    // 摩天轮内部大圆观景窗
    ctx.strokeStyle = '#3B256B';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.arc(340, 470, 275, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(340, 470, 260, 0, Math.PI * 2);
    ctx.stroke();

    // 窗外缓慢移动的彩灯光斑
    for (let i = 0; i < 8; i++) {
      const bx = 120 + ((i * 78 + time * 18) % 440);
      const by = 320 + Math.sin(i * 1.7) * 110;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.32)' : 'rgba(56, 189, 248, 0.32)';
      ctx.beginPath();
      ctx.arc(bx, by, 18 + (i % 3) * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'carousel') {
    // 旋转木马彩条顶棚与金柱
    const colors = ['#FF5C8A', '#FFF3D6', '#38BDF8', '#FFF3D6', '#FBBF24', '#FFF3D6'];
    const stripeW = LOGICAL_WIDTH / colors.length;
    for (let i = 0; i < colors.length; i++) {
      ctx.fillStyle = colors[i];
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.moveTo(i * stripeW, 130);
      ctx.lineTo((i + 1) * stripeW, 130);
      ctx.lineTo((i + 1) * stripeW, 250);
      ctx.arc((i + 0.5) * stripeW, 250, stripeW * 0.5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < 4; i++) {
      const px = 110 + i * 165;
      const poleGrad = ctx.createLinearGradient(px - 8, 0, px + 8, 0);
      poleGrad.addColorStop(0, '#B45309');
      poleGrad.addColorStop(0.5, '#FDE047');
      poleGrad.addColorStop(1, '#92400E');
      ctx.fillStyle = poleGrad;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(px - 7, 220, 14, 510);
    }
    ctx.globalAlpha = 1;
    drawFairyStringLights(ctx, 20, 244, 680, 256, time);
  } else if (theme === 'mirror') {
    // 碎镜迷宫哥特镜面板
    for (let i = 0; i < 4; i++) {
      const mx = 46 + i * 164;
      const mh = 430;
      const my = 250 + (i % 2) * 32;
      ctx.fillStyle = 'rgba(192, 132, 252, 0.13)';
      ctx.strokeStyle = 'rgba(233, 213, 255, 0.42)';
      ctx.lineWidth = 4;
      roundRectPath(ctx, mx, my, 128, mh, 64);
      ctx.fill();
      ctx.stroke();

      // 镜面反光斜纹
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(mx + 20, my + 120);
      ctx.lineTo(mx + 96, my + 56);
      ctx.moveTo(mx + 28, my + 240);
      ctx.lineTo(mx + 108, my + 170);
      ctx.stroke();
    }
  } else if (theme === 'arena' || theme === 'ending_fish') {
    // 爆燃聚光灯束
    const sweep1 = Math.sin(time * 1.4) * 0.22;
    const sweep2 = Math.cos(time * 1.1) * 0.22;
    drawSpotlightBeam(ctx, 80, 120, 320 + sweep1 * 400, 780, 'rgba(255, 198, 71, 0.16)');
    drawSpotlightBeam(ctx, 640, 120, 340 + sweep2 * 400, 780, 'rgba(244, 63, 94, 0.17)');
  } else if (theme === 'secret' || theme === 'clocktower' || theme === 'ending_warm') {
    // 巨型午夜钟楼大钟盘
    const cx = 340;
    const cy = 420;
    const cr = 185;
    ctx.save();
    ctx.strokeStyle =
      theme === 'clocktower' ? 'rgba(244, 114, 182, 0.42)' : 'rgba(253, 224, 71, 0.35)';
    ctx.fillStyle = 'rgba(255, 250, 230, 0.08)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (cr - 26), cy + Math.sin(a) * (cr - 26));
      ctx.lineTo(cx + Math.cos(a) * (cr - 8), cy + Math.sin(a) * (cr - 8));
      ctx.stroke();
    }
    // 指针
    const secAngle = theme === 'clocktower' ? -Math.PI / 2 - time * 1.2 : -Math.PI / 2 + 0.15;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(secAngle) * 130, cy + Math.sin(secAngle) * 130);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(-Math.PI / 2) * 86, cy + Math.sin(-Math.PI / 2) * 86);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawSpotlightBeam(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx - 110, ty);
  ctx.lineTo(tx + 110, ty);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFairyStringLights(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  time: number,
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 232, 163, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) * 0.5, Math.max(y1, y2) + 52, x2, y2);
  ctx.stroke();

  const bulbColors = ['#FFE066', '#FF85B3', '#38BDF8', '#FDBA74'];
  const count = 11;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) * 0.5) + t * t * x2;
    const by =
      (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 52) + t * t * y2;
    const pulse = 0.6 + 0.4 * Math.sin(time * 3.4 + i * 1.1);
    const col = bulbColors[i % bulbColors.length];

    ctx.fillStyle = col;
    ctx.globalAlpha = pulse * 0.32;
    ctx.beginPath();
    ctx.arc(bx, by + 6, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(bx, by + 6, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 2. 绘制圆滚滚高辨识度蛋仔角色（支持 Q 弹果冻形变、7种表情、道具） */
export function drawEggyActor(
  ctx: CanvasRenderingContext2D,
  actor: StageActor,
  time: number,
  extraJiggle = 0,
): void {
  const speed = actor.bounceSpeed ?? 3.6;
  const phase = time * speed + actor.x * 0.015;
  const bounceWave = Math.sin(phase);
  const jelly = bounceWave * 0.055 + extraJiggle * 0.14;
  const scaleX = actor.scale * (1 + jelly);
  const scaleY = actor.scale * (1 - jelly * 0.85);
  const bobY = Math.abs(Math.sin(phase * 0.5)) * -16 * actor.scale;
  const tremble = actor.tremble ?? 0;
  const tx = tremble > 0 ? Math.sin(time * 42 + actor.x) * tremble : 0;
  const ty = tremble > 0 ? Math.cos(time * 37 + actor.y) * tremble * 0.6 : 0;

  ctx.save();
  ctx.translate(actor.x + tx, actor.y + ty);

  // 柔和地面投影
  ctx.save();
  const shadowScale = 1 - Math.abs(bobY) / 140;
  ctx.fillStyle = 'rgba(10, 5, 22, 0.46)';
  ctx.beginPath();
  ctx.ellipse(0, 114 * actor.scale, 86 * actor.scale * shadowScale, 24 * actor.scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 角色外光晕（追捕者/金蛋/特殊气场）
  if (actor.glowColor || actor.id === 'golden' || actor.id === 'hunter') {
    const glow = actor.glowColor ?? (actor.id === 'golden' ? '#FDE047' : '#A855F7');
    const aura = ctx.createRadialGradient(0, bobY, 20, 0, bobY, 175 * actor.scale);
    aura.addColorStop(0, `${glow}55`);
    aura.addColorStop(0.55, `${glow}20`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, bobY, 175 * actor.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(0, bobY);
  ctx.scale(scaleX, scaleY);

  const facing = actor.facing ?? 1;

  if (actor.id === 'hunter') {
    drawHunterEggy(ctx, actor.expression, actor.prop ?? 'none', time, facing);
  } else {
    drawCuteEggy(ctx, actor.id, actor.expression, actor.prop ?? 'none', time, facing);
  }

  ctx.restore();
}

function getEggyPalette(id: EggyCharacterId): {
  light: string;
  mid: string;
  dark: string;
  cheek: string;
  belly: string;
} {
  switch (id) {
    case 'yellow':
      return {
        light: '#FFF380',
        mid: '#FFD428',
        dark: '#F59E0B',
        cheek: '#FF758F',
        belly: '#FFF9C4',
      };
    case 'blue':
      return {
        light: '#BAE6FD',
        mid: '#4CC3FF',
        dark: '#0284C7',
        cheek: '#FF8FA3',
        belly: '#E0F2FE',
      };
    case 'red':
      return {
        light: '#FFA3A3',
        mid: '#FF5964',
        dark: '#DC2626',
        cheek: '#FFB4A2',
        belly: '#FFE4E6',
      };
    case 'pink':
      return {
        light: '#FFD6EA',
        mid: '#FF94C2',
        dark: '#EC4899',
        cheek: '#FF5C8A',
        belly: '#FFF1F7',
      };
    case 'hunter_unmasked':
      return {
        light: '#7C6F9E',
        mid: '#4C406B',
        dark: '#2B2242',
        cheek: '#F472B6',
        belly: '#6D5F8F',
      };
    case 'golden':
      return {
        light: '#FFFCE0',
        mid: '#FACC15',
        dark: '#C27803',
        cheek: '#FB923C',
        belly: '#FEF9C3',
      };
    default:
      return {
        light: '#FFF380',
        mid: '#FFD428',
        dark: '#F59E0B',
        cheek: '#FF758F',
        belly: '#FFF9C4',
      };
  }
}

function tracePlumpEggPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(0, -110);
  ctx.bezierCurveTo(64, -110, 102, -48, 102, 16);
  ctx.bezierCurveTo(102, 78, 60, 106, 0, 106);
  ctx.bezierCurveTo(-60, 106, -102, 78, -102, 16);
  ctx.bezierCurveTo(-102, -48, -64, -110, 0, -110);
  ctx.closePath();
}

function drawCuteEggy(
  ctx: CanvasRenderingContext2D,
  id: EggyCharacterId,
  expression: EggyExpression,
  prop: EggyProp,
  time: number,
  facing: 1 | -1,
): void {
  const pal = getEggyPalette(id);
  const armWave = Math.sin(time * 7.5) * 0.16;

  // 1. 小短脚
  ctx.fillStyle = pal.dark;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(-40, 102, 24, 16, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(40, 102, 24, 16, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 2. 小短手（后手）
  ctx.save();
  ctx.translate(-92 * facing, 22);
  ctx.rotate((-0.45 - armWave) * facing);
  ctx.fillStyle = pal.mid;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. 标志性头顶呆毛 / 蝴蝶结 / 皇冠
  drawEggyHeadgear(ctx, id, pal.mid, pal.dark, time);

  // 4. 圆滚滚蛋仔身体（3D立体柔光渐变）
  const bodyGrad = ctx.createRadialGradient(-34, -46, 14, 0, 8, 134);
  bodyGrad.addColorStop(0, pal.light);
  bodyGrad.addColorStop(0.55, pal.mid);
  bodyGrad.addColorStop(1, pal.dark);
  tracePlumpEggPath(ctx);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 柔亮肚皮高光
  ctx.save();
  ctx.globalAlpha = id === 'golden' ? 0.55 : 0.35;
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(0, 48, 56, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 额头果冻水润高光
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.ellipse(-38, -56, 26, 13, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-16, -74, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 粗轮廓勾边（保证可爱动漫感与高对比度）
  tracePlumpEggPath(ctx);
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.stroke();

  // 蛋小蓝护目镜 / 蛋小红运动头带 / 金蛋星光点缀
  if (id === 'blue') {
    drawBlueGoggles(ctx);
  } else if (id === 'red') {
    drawRedHeadband(ctx);
  } else if (id === 'golden') {
    drawGoldenSparkles(ctx, time);
  }

  // 5. 面部表情
  ctx.save();
  ctx.translate(facing * 10, -8);
  drawEggyFace(ctx, expression, pal.cheek, time, id === 'hunter_unmasked');
  ctx.restore();

  // 6. 前手 + 道具
  ctx.save();
  const handX = 94 * facing;
  const handY = prop === 'salted_fish' ? 4 : 22;
  ctx.translate(handX, handY);
  ctx.rotate((0.35 + armWave) * facing);
  ctx.fillStyle = pal.mid;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (prop !== 'none') {
    drawActorProp(ctx, prop, facing, time);
  }
  ctx.restore();
}

function drawEggyHeadgear(
  ctx: CanvasRenderingContext2D,
  id: EggyCharacterId,
  midColor: string,
  darkColor: string,
  time: number,
): void {
  const sway = Math.sin(time * 5.2) * 0.14;
  ctx.save();
  ctx.translate(0, -106);
  ctx.rotate(sway);
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 5.5;

  if (id === 'pink') {
    // 可爱大蝴蝶结
    ctx.fillStyle = '#FF4D8D';
    ctx.beginPath();
    ctx.ellipse(-26, -6, 26, 16, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(26, -6, 26, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE4F0';
    ctx.beginPath();
    ctx.arc(0, -4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'golden') {
    // 悬浮皇冠
    ctx.translate(0, -14 + Math.sin(time * 4) * 5);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(-36, 8);
    ctx.lineTo(-42, -26);
    ctx.lineTo(-16, -8);
    ctx.lineTo(0, -34);
    ctx.lineTo(16, -8);
    ctx.lineTo(42, -26);
    ctx.lineTo(36, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -8, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 经典蛋仔Q弹小呆毛
    ctx.fillStyle = midColor;
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.quadraticCurveTo(-22, -28, 6, -34);
    ctx.quadraticCurveTo(22, -38, 14, -14);
    ctx.quadraticCurveTo(10, -2, 8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (id === 'red' || id === 'blue') {
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.quadraticCurveTo(28, -22, 34, -8);
      ctx.quadraticCurveTo(24, 4, 10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBlueGoggles(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(0, -68);
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 4.5;
  ctx.fillStyle = '#1E3A8A';
  roundRectPath(ctx, -64, -10, 128, 18, 9);
  ctx.fill();
  ctx.stroke();

  // 双护目镜片
  for (const gx of [-26, 26]) {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(gx, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(gx, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(gx - 4, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRedHeadband(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = '#FFF5D6';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -18, 74, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();
  ctx.restore();
}

function drawGoldenSparkles(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.save();
  const points = [
    [-76, -68],
    [82, -52],
    [-86, 42],
    [76, 56],
  ];
  for (let i = 0; i < points.length; i++) {
    const [px, py] = points[i];
    const pulse = 0.55 + 0.45 * Math.sin(time * 5 + i * 1.7);
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = pulse;
    drawFourPointStar(ctx, px, py, 14 * pulse, 5 * pulse);
    ctx.fill();
  }
  ctx.restore();
}

/** 绘制神秘惊魂夜追捕者（深紫斗篷 + 发光面具 + 飘动幽火） */
function drawHunterEggy(
  ctx: CanvasRenderingContext2D,
  expression: EggyExpression,
  prop: EggyProp,
  time: number,
  facing: 1 | -1,
): void {
  const floatWave = Math.sin(time * 3.2) * 6;

  // 飘动暗影斗篷主体
  ctx.save();
  const cloakGrad = ctx.createLinearGradient(0, -125, 0, 120);
  cloakGrad.addColorStop(0, '#3B1D6A');
  cloakGrad.addColorStop(0.5, '#1D1036');
  cloakGrad.addColorStop(1, '#0C0618');
  ctx.fillStyle = cloakGrad;
  ctx.strokeStyle = '#7C3AED';
  ctx.lineWidth = 5;

  ctx.beginPath();
  ctx.moveTo(0, -126);
  ctx.bezierCurveTo(78, -118, 114, -36, 116, 86);
  ctx.lineTo(78, 116 + floatWave * 0.5);
  ctx.lineTo(38, 96);
  ctx.lineTo(0, 120 - floatWave * 0.5);
  ctx.lineTo(-38, 96);
  ctx.lineTo(-78, 116 + floatWave * 0.5);
  ctx.lineTo(-116, 86);
  ctx.bezierCurveTo(-114, -36, -78, -118, 0, -126);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 兜帽尖角与紫色描边
  ctx.fillStyle = '#120826';
  ctx.beginPath();
  ctx.ellipse(facing * 8, -18, 72, 78, 0, 0, Math.PI * 2);
  ctx.fill();

  // 标志性夜光惊魂面具（带优雅紫金纹路）
  ctx.save();
  ctx.translate(facing * 12, -16);
  const maskGrad = ctx.createRadialGradient(-16, -24, 8, 0, 0, 74);
  maskGrad.addColorStop(0, '#FFFFFF');
  maskGrad.addColorStop(0.7, '#E9D5FF');
  maskGrad.addColorStop(1, '#C4B5FD');
  ctx.fillStyle = maskGrad;
  ctx.strokeStyle = '#311B54';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 58, 66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 面具裂痕（sad / panic 时清晰显现）
  if (expression === 'sad' || expression === 'panic') {
    ctx.strokeStyle = '#6D28D9';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-18, -58);
    ctx.lineTo(-8, -32);
    ctx.lineTo(-22, -12);
    ctx.lineTo(-10, 6);
    ctx.stroke();
  }

  // 面具发光双眸
  const eyeGlow =
    expression === 'sad' ? '#60A5FA' : expression === 'panic' ? '#FDE047' : '#F43F5E';
  ctx.fillStyle = '#1E1033';
  if (expression === 'panic') {
    ctx.beginPath();
    ctx.arc(-22, -4, 15, 0, Math.PI * 2);
    ctx.arc(22, -4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.arc(-22, -4, 7, 0, Math.PI * 2);
    ctx.arc(22, -4, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'sad') {
    ctx.beginPath();
    ctx.ellipse(-22, -2, 13, 15, 0.25, 0, Math.PI * 2);
    ctx.ellipse(22, -2, 13, 15, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#93C5FD';
    ctx.beginPath();
    ctx.arc(-20, 2, 7, 0, Math.PI * 2);
    ctx.arc(24, 2, 7, 0, Math.PI * 2);
    ctx.fill();
    // 泪光
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(-22, 18 + Math.sin(time * 4) * 3, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 神秘威压发光眼
    ctx.beginPath();
    ctx.moveTo(-38, -14);
    ctx.quadraticCurveTo(-22, -2, -8, -8);
    ctx.quadraticCurveTo(-22, 10, -38, -14);
    ctx.moveTo(38, -14);
    ctx.quadraticCurveTo(22, -2, 8, -8);
    ctx.quadraticCurveTo(22, 10, 38, -14);
    ctx.fill();

    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.arc(-22, -4, 5.5, 0, Math.PI * 2);
    ctx.arc(22, -4, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 面具紫金额头花纹
  ctx.fillStyle = '#7C3AED';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(10, -34);
  ctx.lineTo(0, -24);
  ctx.lineTo(-10, -34);
  ctx.closePath();
  ctx.fill();

  // 面具神秘笑纹
  ctx.strokeStyle = '#311B54';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (expression === 'sad') {
    ctx.arc(0, 34, 14, Math.PI * 1.15, Math.PI * 1.85);
  } else if (expression === 'panic') {
    ctx.ellipse(0, 28, 12, 15, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(-24, 22);
    ctx.quadraticCurveTo(0, 38, 24, 22);
  }
  ctx.stroke();
  ctx.restore();

  // 手提幽蓝灯笼（置于外侧高举，避免被前景蛋仔遮挡）
  if (prop === 'lantern') {
    ctx.save();
    ctx.translate(-facing * 102, -4 + Math.sin(time * 4) * 5);
    drawActorProp(ctx, 'lantern', facing, time);
    ctx.restore();
  }

  ctx.restore();
}

function drawEggyFace(
  ctx: CanvasRenderingContext2D,
  expression: EggyExpression,
  cheekColor: string,
  time: number,
  isDarkBody: boolean,
): void {
  const blinkCycle = time % 3.4;
  const isBlinking = expression === 'blink' && blinkCycle > 3.22;

  // 腮红
  ctx.save();
  ctx.fillStyle = cheekColor;
  ctx.globalAlpha = expression === 'corrupted' ? 0.25 : 0.7;
  ctx.beginPath();
  ctx.ellipse(-44, 16, 17, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(44, 16, 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const eyeY = -8;
  const leftEyeX = -28;
  const rightEyeX = 28;

  if (isBlinking) {
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(leftEyeX, eyeY + 4, 13, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightEyeX, eyeY + 4, 13, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (expression === 'panic') {
    // 惊恐大白眼 + 颤抖小瞳孔
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 17, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const jitter = Math.sin(time * 48) * 1.8;
      ctx.fillStyle = OUTLINE_COLOR;
      ctx.beginPath();
      ctx.arc(ex + jitter, eyeY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 2, eyeY - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // 额头蓝色惊悚竖线 + 飞出汗滴
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-48 + i * 9, -56);
      ctx.lineTo(-48 + i * 9, -36);
      ctx.stroke();
    }
    drawSweatDrop(ctx, 56, -42 + Math.sin(time * 10) * 6);
  } else if (expression === 'starry') {
    // 璀璨星星眼
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = isDarkBody ? '#130D24' : OUTLINE_COLOR;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 16, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      const pulse = 0.85 + 0.2 * Math.sin(time * 7);
      ctx.fillStyle = '#FFF380';
      drawFourPointStar(ctx, ex, eyeY - 1, 12 * pulse, 4.5 * pulse);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 6, eyeY + 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expression === 'smug') {
    // 得意酷炫挑眉眼
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = OUTLINE_COLOR;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 2, 15, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 4, eyeY - 3, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 18, eyeY - 22);
    ctx.lineTo(leftEyeX + 12, eyeY - 14);
    ctx.moveTo(rightEyeX + 18, eyeY - 22);
    ctx.lineTo(rightEyeX - 12, eyeY - 14);
    ctx.stroke();
  } else if (expression === 'corrupted') {
    // 黑化炫酷紫光眸
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = '#140826';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 16, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E879F9';
      ctx.beginPath();
      ctx.arc(ex, eyeY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 3, eyeY - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#3B0764';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 14, eyeY - 20);
    ctx.lineTo(leftEyeX + 12, eyeY - 12);
    ctx.moveTo(rightEyeX + 14, eyeY - 20);
    ctx.lineTo(rightEyeX - 12, eyeY - 12);
    ctx.stroke();
  } else {
    // blink / sweat / sad：招牌圆润高光大眼
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = isDarkBody ? '#120C21' : OUTLINE_COLOR;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 15, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 4, eyeY - 5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 5, eyeY + 5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (expression === 'sweat') {
      drawSweatDrop(ctx, 56, -34 + ((time * 26) % 14));
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 16, eyeY - 16);
      ctx.lineTo(leftEyeX + 10, eyeY - 24);
      ctx.moveTo(rightEyeX + 16, eyeY - 16);
      ctx.lineTo(rightEyeX - 10, eyeY - 24);
      ctx.stroke();
    } else if (expression === 'sad') {
      ctx.fillStyle = '#93C5FD';
      ctx.beginPath();
      ctx.arc(leftEyeX - 6, eyeY + 14, 5.5, 0, Math.PI * 2);
      ctx.arc(rightEyeX + 6, eyeY + 14, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDarkBody ? '#E9D5FF' : OUTLINE_COLOR;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 15, eyeY - 15);
      ctx.lineTo(leftEyeX + 8, eyeY - 23);
      ctx.moveTo(rightEyeX + 15, eyeY - 15);
      ctx.lineTo(rightEyeX - 8, eyeY - 23);
      ctx.stroke();
    }
  }

  // 嘴巴
  ctx.strokeStyle = isDarkBody ? '#F5F3FF' : OUTLINE_COLOR;
  ctx.lineWidth = 4.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (expression === 'panic') {
    ctx.fillStyle = '#FF5D73';
    ctx.beginPath();
    ctx.ellipse(0, 26, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'starry' || expression === 'blink') {
    // 萌萌 ω 猫嘴笑
    ctx.beginPath();
    ctx.moveTo(-14, 20);
    ctx.quadraticCurveTo(-7, 30, 0, 22);
    ctx.quadraticCurveTo(7, 30, 14, 20);
    ctx.stroke();
  } else if (expression === 'smug' || expression === 'corrupted') {
    ctx.beginPath();
    ctx.moveTo(-16, 22);
    ctx.quadraticCurveTo(2, 33, 18, 17);
    ctx.stroke();
  } else if (expression === 'sad') {
    ctx.beginPath();
    ctx.arc(0, 32, 11, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // sweat 紧张小波浪嘴
    ctx.beginPath();
    ctx.moveTo(-12, 24);
    ctx.quadraticCurveTo(-5, 19, 0, 24);
    ctx.quadraticCurveTo(5, 29, 12, 24);
    ctx.stroke();
  }
}

function drawSweatDrop(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.fillStyle = '#38BDF8';
  ctx.strokeStyle = '#0369A1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 16);
  ctx.quadraticCurveTo(x + 13, y + 2, x, y + 14);
  ctx.quadraticCurveTo(x - 13, y + 2, x, y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x - 3, y + 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawActorProp(
  ctx: CanvasRenderingContext2D,
  prop: EggyProp,
  facing: 1 | -1,
  time: number,
): void {
  ctx.save();
  if (prop === 'salted_fish') {
    // 蛋仔派对招牌咸鱼棒！
    ctx.translate(10 * facing, -36);
    ctx.rotate(-0.45 * facing + Math.sin(time * 9) * 0.08);
    ctx.scale(facing, 1);

    // 鱼身
    const fishGrad = ctx.createLinearGradient(-14, -74, 18, 40);
    fishGrad.addColorStop(0, '#E0F2FE');
    fishGrad.addColorStop(0.55, '#7DD3FC');
    fishGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = fishGrad;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5;

    ctx.beginPath();
    ctx.ellipse(0, -24, 24, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 鱼尾（握柄）
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.lineTo(-20, 62);
    ctx.lineTo(0, 50);
    ctx.lineTo(20, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 滑稽呆萌死鱼眼 + 腮线
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(8, -56, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = OUTLINE_COLOR;
    ctx.beginPath();
    ctx.arc(9, -56, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // 鳞片高光
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-4, -22, 8, 0.4, 2.5);
    ctx.stroke();
  } else if (prop === 'lantern') {
    // 追捕者幽蓝魂火灯笼
    const sway = Math.sin(time * 3.8) * 0.14;
    ctx.rotate(sway);
    const glow = ctx.createRadialGradient(0, 26, 4, 0, 26, 62);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.72)');
    glow.addColorStop(0.5, 'rgba(168, 85, 247, 0.35)');
    glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 26, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#E9D5FF';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#1E1038';
    roundRectPath(ctx, -18, 2, 36, 48, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#67E8F9';
    ctx.beginPath();
    ctx.ellipse(0, 28, 10, 15 + Math.sin(time * 12) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'candy') {
    // 蛋小粉暖心彩虹糖
    ctx.translate(6 * facing, -20);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 28);
    ctx.stroke();

    ctx.fillStyle = '#FF70A6';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -14, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFF380';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -14, 10, 0, Math.PI * 1.6);
    ctx.stroke();
  } else if (prop === 'key') {
    // 黎明电闸金钥匙
    ctx.translate(10 * facing, -16);
    ctx.rotate(-0.4 * facing);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -24, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-5, -10, 10, 38);
    ctx.strokeRect(-5, -10, 10, 38);
    ctx.fillRect(5, 8, 12, 7);
    ctx.fillRect(5, 20, 10, 7);
  }
  ctx.restore();
}

/** 3. 心跳红光脉冲暗角 */
export function drawHeartbeatVignette(
  ctx: CanvasRenderingContext2D,
  intensity: number,
  time: number,
  urgentBoost = 0,
): void {
  if (intensity <= 0.01 && urgentBoost <= 0.01) return;
  const beat = Math.pow(0.5 + 0.5 * Math.sin(time * (4.2 + urgentBoost * 5.2)), 2);
  const alpha = Math.min(0.75, (intensity * 0.34 + urgentBoost * 0.32) * (0.45 + 0.55 * beat));

  const grad = ctx.createRadialGradient(
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.44,
    200,
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.48,
    780,
  );
  grad.addColorStop(0, 'rgba(225, 29, 72, 0)');
  grad.addColorStop(0.68, `rgba(190, 24, 93, ${alpha * 0.36})`);
  grad.addColorStop(1, `rgba(225, 29, 72, ${alpha})`);

  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.restore();
}

/** 4. 顶部安全区 HUD（静音 + 结局图鉴入口 + 当前幕标题） */
export function drawTopHud(
  ctx: CanvasRenderingContext2D,
  muted: boolean,
  unlockedCount: number,
  totalEndings: number,
  chapterTitle: string,
  hoveredId: string | null,
): void {
  // 静音按钮 (88x88)
  const muteRect = UI_RECTS.muteButton;
  drawHudPillButton(ctx, muteRect, hoveredId === 'mute', '#26174A', '#6D4AFF');
  drawSpeakerIcon(ctx, muteRect.x + muteRect.w / 2, muteRect.y + muteRect.h / 2, muted);

  // 图鉴入口按钮 (168x88)
  const galRect = UI_RECTS.galleryButton;
  drawHudPillButton(ctx, galRect, hoveredId === 'gallery', '#26174A', '#F59E0B');
  ctx.save();
  ctx.fillStyle = '#FDE047';
  drawFourPointStar(ctx, galRect.x + 30, galRect.y + galRect.h / 2, 13, 5);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 24px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`图鉴 ${unlockedCount}/${totalEndings}`, galRect.x + 50, galRect.y + galRect.h / 2 + 1);
  ctx.restore();

  // 当前幕标签（纯信息展示，深底高对比）
  const chapRect = UI_RECTS.chapterBadge;
  ctx.save();
  ctx.fillStyle = 'rgba(14, 8, 34, 0.88)';
  ctx.strokeStyle = 'rgba(255, 232, 163, 0.45)';
  ctx.lineWidth = 2.8;
  roundRectPath(ctx, chapRect.x, chapRect.y, chapRect.w, chapRect.h, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.font = `800 23px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(chapterTitle, chapRect.x + chapRect.w / 2, chapRect.y + chapRect.h / 2 + 1);
  ctx.restore();
}

function drawHudPillButton(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  hovered: boolean,
  bg: string,
  border: string,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 24, 0.55)';
  roundRectPath(ctx, rect.x, rect.y + 5, rect.w, rect.h, 24);
  ctx.fill();

  ctx.fillStyle = hovered ? '#3A236E' : bg;
  ctx.strokeStyle = hovered ? '#FDE047' : border;
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 24);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSpeakerIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  muted: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = muted ? '#94A3B8' : '#FFE066';
  ctx.strokeStyle = muted ? '#94A3B8' : '#FFE066';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-16, -7);
  ctx.lineTo(-6, -7);
  ctx.lineTo(6, -16);
  ctx.lineTo(6, 16);
  ctx.lineTo(-6, 7);
  ctx.lineTo(-16, 7);
  ctx.closePath();
  ctx.fill();

  if (muted) {
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(11, -9);
    ctx.lineTo(23, 9);
    ctx.moveTo(23, -9);
    ctx.lineTo(11, 9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(7, 0, 11, -0.75, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, 0, 18, -0.75, 0.75);
    ctx.stroke();
  }
  ctx.restore();
}

/** 5. 漫感对话气泡 */
export function drawDialogueBubble(
  ctx: CanvasRenderingContext2D,
  speaker: string,
  speakerColor: string,
  text: string,
  isFeedback = false,
): void {
  const box = UI_RECTS.dialogueBox;
  ctx.save();

  // 外阴影
  ctx.fillStyle = 'rgba(11, 5, 26, 0.55)';
  roundRectPath(ctx, box.x + 4, box.y + 8, box.w, box.h, 28);
  ctx.fill();

  // 气泡主体
  ctx.fillStyle = isFeedback ? '#FFF4D6' : '#FFFDF8';
  ctx.strokeStyle = isFeedback ? '#F59E0B' : OUTLINE_COLOR;
  ctx.lineWidth = 5;
  roundRectPath(ctx, box.x, box.y, box.w, box.h, 28);
  ctx.fill();
  ctx.stroke();

  // 指向舞台角色的小尖角
  ctx.fillStyle = isFeedback ? '#FFF4D6' : '#FFFDF8';
  ctx.beginPath();
  ctx.moveTo(box.x + 174, box.y + 2);
  ctx.lineTo(box.x + 198, box.y - 22);
  ctx.lineTo(box.x + 224, box.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = isFeedback ? '#F59E0B' : OUTLINE_COLOR;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(box.x + 174, box.y);
  ctx.lineTo(box.x + 198, box.y - 22);
  ctx.lineTo(box.x + 224, box.y);
  ctx.stroke();

  // 说话角色铭牌
  ctx.font = `800 22px ${FONT_FAMILY}`;
  const tagText = speaker;
  const tagW = Math.min(280, Math.max(116, ctx.measureText(tagText).width + 38));
  const tagX = box.x + 24;
  const tagY = box.y - 24;
  ctx.fillStyle = speakerColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 4;
  roundRectPath(ctx, tagX, tagY, tagW, 44, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E102E';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, tagX + tagW / 2, tagY + 23);

  // 台词正文
  ctx.fillStyle = '#1E1130';
  ctx.font = `700 27px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = wrapTextLines(ctx, text, box.w - 52, 3);
  const lineH = 38;
  const startY = box.y + (lines.length <= 2 ? 42 : 28);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], box.x + 26, startY + i * lineH);
  }

  ctx.restore();
}

/** 6. 紧迫倒计时进度条 */
export function drawTimerBar(
  ctx: CanvasRenderingContext2D,
  remaining: number,
  total: number,
  time: number,
): void {
  const bar = UI_RECTS.timerBar;
  const ratio = Math.max(0, Math.min(1, remaining / Math.max(0.01, total)));
  const isUrgent = remaining <= 1.4;
  const shakeX = isUrgent ? Math.sin(time * 48) * 3 : 0;

  ctx.save();
  ctx.translate(shakeX, 0);

  // 底槽
  ctx.fillStyle = 'rgba(16, 8, 36, 0.85)';
  ctx.strokeStyle = isUrgent ? '#FB7185' : 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, bar.x, bar.y, bar.w - 94, bar.h, 17);
  ctx.fill();
  ctx.stroke();

  // 能量条填充
  const innerW = (bar.w - 102) * ratio;
  if (innerW > 4) {
    const fillGrad = ctx.createLinearGradient(bar.x, 0, bar.x + bar.w - 100, 0);
    if (isUrgent) {
      fillGrad.addColorStop(0, '#FF2E63');
      fillGrad.addColorStop(1, '#FF9F1C');
    } else {
      fillGrad.addColorStop(0, '#FF5C8A');
      fillGrad.addColorStop(0.55, '#FFB800');
      fillGrad.addColorStop(1, '#FFF380');
    }
    ctx.fillStyle = fillGrad;
    roundRectPath(ctx, bar.x + 4, bar.y + 4, innerW, bar.h - 8, 13);
    ctx.fill();
  }

  // 倒计时秒数（右侧独立紧凑读数）
  const secText = `${Math.max(0, remaining).toFixed(1)}s`;
  ctx.fillStyle = isUrgent ? '#FF4D6D' : '#FFE066';
  ctx.font = `900 28px ${FONT_FAMILY}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 5;
  ctx.strokeText(secText, bar.x + bar.w, bar.y + bar.h / 2 + 1);
  ctx.fillText(secText, bar.x + bar.w, bar.y + bar.h / 2 + 1);

  ctx.restore();
}

/** 7. 大号立体触感抉择按钮（热区 566x112 >= 88x88） */
export function drawChoiceButton(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  index: 0 | 1,
  option: ChoiceOption,
  hovered: boolean,
  pressed: boolean,
  selected: boolean,
): void {
  const accentMap: Record<
    ChoiceOption['accent'],
    { top: string; bottom: string; lip: string; badge: string; text: string }
  > = {
    gold: {
      top: '#FFE055',
      bottom: '#FFA800',
      lip: '#B45309',
      badge: '#2A163A',
      text: '#1E102E',
    },
    crimson: {
      top: '#FF6B7A',
      bottom: '#E11D48',
      lip: '#881337',
      badge: '#FFF380',
      text: '#FFFFFF',
    },
    cyan: {
      top: '#5CE1FF',
      bottom: '#0284C7',
      lip: '#075985',
      badge: '#FFF380',
      text: '#FFFFFF',
    },
    pink: {
      top: '#FF8AC1',
      bottom: '#DB2777',
      lip: '#831843',
      badge: '#FFF380',
      text: '#FFFFFF',
    },
    violet: {
      top: '#B57BFF',
      bottom: '#7C3AED',
      lip: '#4C1D95',
      badge: '#FFF380',
      text: '#FFFFFF',
    },
  };

  const theme = accentMap[option.accent];
  const pressOffset = pressed ? 5 : 0;

  ctx.save();
  // 底部立体厚阴影
  ctx.fillStyle = theme.lip;
  roundRectPath(ctx, rect.x, rect.y + 8, rect.w, rect.h, 28);
  ctx.fill();

  // 主体
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  grad.addColorStop(0, theme.top);
  grad.addColorStop(1, theme.bottom);
  ctx.fillStyle = grad;
  ctx.strokeStyle = selected ? '#FFFFFF' : hovered ? '#FFF7AE' : OUTLINE_COLOR;
  ctx.lineWidth = selected || hovered ? 5.5 : 4.5;
  roundRectPath(ctx, rect.x, rect.y + pressOffset, rect.w, rect.h, 28);
  ctx.fill();
  ctx.stroke();

  // 顶部纤细高光带（不遮压文字区域）
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  roundRectPath(ctx, rect.x + 22, rect.y + pressOffset + 6, rect.w - 44, 10, 5);
  ctx.fill();

  // 左侧 A/B 圆形徽章
  const badgeCx = rect.x + 56;
  const badgeCy = rect.y + pressOffset + rect.h / 2;
  ctx.fillStyle = theme.badge;
  ctx.beginPath();
  ctx.arc(badgeCx, badgeCy, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = option.accent === 'gold' ? '#FFE066' : '#1E102E';
  ctx.font = `900 30px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(index === 0 ? 'A' : 'B', badgeCx, badgeCy + 2);

  // 主选项文字（带清晰暗影增强对比度）
  ctx.font = `800 30px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (option.accent !== 'gold') {
    ctx.fillStyle = 'rgba(18, 8, 34, 0.42)';
    ctx.fillText(option.label, rect.x + 102, rect.y + pressOffset + 45);
  }
  ctx.fillStyle = theme.text;
  ctx.fillText(option.label, rect.x + 102, rect.y + pressOffset + 43);

  // 副标题线索
  ctx.fillStyle = option.accent === 'gold' ? 'rgba(30,16,46,0.82)' : 'rgba(255,255,255,0.92)';
  ctx.font = `600 20px ${FONT_FAMILY}`;
  ctx.fillText(option.sublabel, rect.x + 102, rect.y + pressOffset + 80);

  // 右侧箭头提示
  ctx.fillStyle = theme.text;
  ctx.font = `900 28px ${FONT_FAMILY}`;
  ctx.textAlign = 'right';
  ctx.fillText('›', rect.x + rect.w - 26, rect.y + pressOffset + rect.h / 2);

  ctx.restore();
}

/** 8. 通用大号行动按钮（重玩 / 查看图鉴 / 返回） */
export function drawActionButton(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  label: string,
  variant: 'primary' | 'secondary' | 'back',
  hovered: boolean,
): void {
  ctx.save();
  const isPrimary = variant === 'primary';
  const isBack = variant === 'back';

  const lip = isPrimary ? '#B45309' : '#1E1038';
  const top = isPrimary ? '#FFE055' : isBack ? '#352063' : '#3B236E';
  const bottom = isPrimary ? '#FF9F0A' : isBack ? '#241447' : '#25144D';
  const textCol = isPrimary ? '#1F1030' : '#FFFFFF';

  ctx.fillStyle = lip;
  roundRectPath(ctx, rect.x, rect.y + 6, rect.w, rect.h, 24);
  ctx.fill();

  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.strokeStyle = hovered ? '#FFF7AE' : isPrimary ? OUTLINE_COLOR : '#A78BFA';
  ctx.lineWidth = hovered ? 5 : 4;
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textCol;
  ctx.font = `800 ${isBack ? 24 : 30}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
}

/** 9. 结局结算卡片 */
export function drawEndingCard(
  ctx: CanvasRenderingContext2D,
  ending: EndingConfig,
  unlockedCount: number,
  totalEndings: number,
  isNewUnlock: boolean,
): void {
  const card = UI_RECTS.endingCard;
  ctx.save();

  // 卡片阴影
  ctx.fillStyle = 'rgba(7, 3, 18, 0.65)';
  roundRectPath(ctx, card.x + 4, card.y + 10, card.w, card.h, 30);
  ctx.fill();

  // 卡片主体（深色质感与亮边框对比）
  const bgGrad = ctx.createLinearGradient(card.x, card.y, card.x, card.y + card.h);
  bgGrad.addColorStop(0, 'rgba(34, 20, 66, 0.96)');
  bgGrad.addColorStop(1, 'rgba(18, 10, 38, 0.98)');
  ctx.fillStyle = bgGrad;
  ctx.strokeStyle = ending.accentColor;
  ctx.lineWidth = 5;
  roundRectPath(ctx, card.x, card.y, card.w, card.h, 30);
  ctx.fill();
  ctx.stroke();

  // 顶部类别与 NEW 提示
  ctx.fillStyle = ending.accentColor;
  ctx.font = `800 24px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const topLine = isNewUnlock
    ? `${ending.category} · 新结局解锁！`
    : `${ending.category} · 结局 #${ending.order}`;
  ctx.fillText(topLine, card.x + card.w / 2, card.y + 24);

  // 结局大标题
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 44px ${FONT_FAMILY}`;
  ctx.fillText(ending.title, card.x + card.w / 2, card.y + 62);

  // 趣味称号条
  const badgeW = 290;
  const badgeX = card.x + (card.w - badgeW) / 2;
  const badgeY = card.y + 124;
  ctx.fillStyle = ending.accentColor;
  roundRectPath(ctx, badgeX, badgeY, badgeW, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#1B0F2E';
  ctx.font = `800 23px ${FONT_FAMILY}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(`称号：${ending.funTitle}`, card.x + card.w / 2, badgeY + 23);

  // 剧情结语
  ctx.fillStyle = '#E9E2FF';
  ctx.font = `600 24px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = wrapTextLines(ctx, ending.summary, card.w - 64, 3);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], card.x + 32, card.y + 188 + i * 34);
  }

  // 已解锁结局进度条
  const progY = card.y + 308;
  const progW = card.w - 64;
  const progX = card.x + 32;
  ctx.fillStyle = '#C4B5FD';
  ctx.font = `700 20px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.fillText('惊魂夜结局收集进度', progX, progY - 26);

  ctx.fillStyle = '#FFE066';
  ctx.textAlign = 'right';
  ctx.fillText(`${unlockedCount} / ${totalEndings}`, progX + progW, progY - 26);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRectPath(ctx, progX, progY + 4, progW, 20, 10);
  ctx.fill();

  const fillW = Math.max(20, (progW * unlockedCount) / Math.max(1, totalEndings));
  ctx.fillStyle = ending.accentColor;
  roundRectPath(ctx, progX, progY + 4, fillW, 20, 10);
  ctx.fill();

  ctx.restore();
}

/** 10. 结局图鉴全屏 Canvas 面板 */
export function drawEndingGallery(
  ctx: CanvasRenderingContext2D,
  unlockedIds: string[],
  hoveredId: string | null,
  time: number,
): void {
  drawBackdrop(ctx, 'secret', time);

  // 顶部返回与图鉴标题（全部在安全区内）
  drawActionButton(ctx, UI_RECTS.galleryBackButton, '← 返回', 'back', hoveredId === 'back');

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 32px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('结局图鉴', 188, 178);

  ctx.fillStyle = '#FFE066';
  ctx.font = `700 22px ${FONT_FAMILY}`;
  ctx.fillText(`已收集 ${unlockedIds.length} / ${ENDING_LIST.length} 种惊魂夜结局`, 188, 216);
  ctx.restore();

  // 5 张结局卡片
  for (let i = 0; i < ENDING_LIST.length; i++) {
    const ending = ENDING_LIST[i];
    const rect = UI_RECTS.galleryCards[i];
    if (!rect) continue;
    const unlocked = unlockedIds.includes(ending.id);
    const hovered = hoveredId === `ending_${ending.id}`;

    ctx.save();
    ctx.fillStyle = unlocked
      ? hovered
        ? 'rgba(54, 32, 98, 0.96)'
        : 'rgba(34, 20, 66, 0.92)'
      : 'rgba(20, 12, 42, 0.85)';
    ctx.strokeStyle = unlocked
      ? hovered
        ? '#FFF7AE'
        : ending.accentColor
      : 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = unlocked ? 4 : 3;
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 24);
    ctx.fill();
    ctx.stroke();

    // 左侧迷你蛋仔头像框
    const thumbX = rect.x + 64;
    const thumbY = rect.y + rect.h / 2;
    ctx.fillStyle = unlocked ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(thumbX, thumbY, 46, 0, Math.PI * 2);
    ctx.fill();

    if (unlocked) {
      const leadActor = ending.actors[ending.actors.length - 1];
      drawEggyActor(
        ctx,
        {
          ...leadActor,
          x: thumbX,
          y: thumbY + 4,
          scale: 0.34,
          tremble: 0,
          bounceSpeed: 2.2,
        },
        time,
      );
    } else {
      ctx.fillStyle = '#64748B';
      ctx.font = `900 42px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', thumbX, thumbY + 2);
    }

    // 右侧文字信息
    const textX = rect.x + 126;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    if (unlocked) {
      ctx.fillStyle = ending.accentColor;
      ctx.font = `800 20px ${FONT_FAMILY}`;
      ctx.fillText(`${ending.category} · ${ending.funTitle}`, textX, rect.y + 22);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 30px ${FONT_FAMILY}`;
      ctx.fillText(ending.title, textX, rect.y + 52);

      ctx.fillStyle = '#DDD6FE';
      ctx.font = `600 19px ${FONT_FAMILY}`;
      const lines = wrapTextLines(ctx, ending.summary, rect.w - 160, 2);
      for (let li = 0; li < lines.length; li++) {
        ctx.fillText(lines[li], textX, rect.y + 96 + li * 26);
      }

      ctx.fillStyle = '#FFE066';
      ctx.font = `700 20px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText('回看 ›', rect.x + rect.w - 20, rect.y + 24);
    } else {
      ctx.fillStyle = '#94A3B8';
      ctx.font = `800 20px ${FONT_FAMILY}`;
      ctx.fillText(`${ending.category} · 未解锁`, textX, rect.y + 24);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `800 26px ${FONT_FAMILY}`;
      ctx.fillText('？？？', textX, rect.y + 56);

      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 19px ${FONT_FAMILY}`;
      const hintLines = wrapTextLines(ctx, ending.hint, rect.w - 154, 2);
      for (let li = 0; li < hintLines.length; li++) {
        ctx.fillText(hintLines[li], textX, rect.y + 98 + li * 26);
      }
    }
    ctx.restore();
  }

  // 底部开启新局按钮
  drawActionButton(
    ctx,
    UI_RECTS.galleryStartButton,
    '开启新一轮惊魂夜',
    'primary',
    hoveredId === 'gallery_start',
  );
}
