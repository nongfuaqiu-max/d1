/**
 * 游戏主控引擎：调度 FeedScene 与 DetailScene，管理 720x1560 高 DPR 全屏 Canvas 渲染循环与单击输入映射。
 */

import { audioAdapter, type AudioAdapter } from '../adapters/audio';
import { storageAdapter, type StorageAdapter } from '../adapters/storage';
import { ENDING_LIST, FEED_START_NODE_ID } from '../data/story';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  clientToLogical,
  computeViewportTransform,
  type ViewportTransform,
} from './layout';
import { DetailScene } from '../scenes/detailScene';
import { FeedScene } from '../scenes/feedScene';

export type ActiveSceneName = 'feed' | 'detail';

export class EggyGameEngine {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly feedScene: FeedScene;
  private readonly detailScene: DetailScene;

  private activeScene: ActiveSceneName = 'feed';
  private rafId = 0;
  private lastTimestamp = 0;
  private running = false;
  private transform: ViewportTransform = computeViewportTransform(LOGICAL_WIDTH, LOGICAL_HEIGHT);

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly audio: AudioAdapter = audioAdapter,
    private readonly storage: StorageAdapter = storageAdapter,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to acquire 2D rendering context');
    }
    this.ctx = ctx;

    // 恢复静音设置
    const saved = this.storage.load();
    this.audio.setMuted(saved.muted);

    this.feedScene = new FeedScene(this.audio, this.storage, {
      onEnterDetailNode: (nextNodeId) => {
        this.activeScene = 'detail';
        this.detailScene.enterNode(nextNodeId);
        this.syncDocumentState();
      },
      onOpenGallery: () => {
        this.activeScene = 'detail';
        this.detailScene.openGallery('feed');
        this.syncDocumentState();
      },
      onStateChange: () => this.syncDocumentState(),
    });

    this.detailScene = new DetailScene(this.audio, this.storage, {
      onRestartFeed: () => {
        this.activeScene = 'feed';
        this.feedScene.reset();
        this.syncDocumentState();
      },
      onStateChange: () => this.syncDocumentState(),
    });
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.resize();
    this.feedScene.reset();
    this.syncDocumentState();
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    this.running = false;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.audio.stopAll();
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const cssWidth = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const cssHeight = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);

    this.transform = computeViewportTransform(cssWidth, cssHeight);
  }

  public handlePointerMove(clientX: number, clientY: number): void {
    const pt = this.mapPointer(clientX, clientY);
    if (this.activeScene === 'feed') {
      this.feedScene.handlePointerMove(pt.x, pt.y);
    } else {
      this.detailScene.handlePointerMove(pt.x, pt.y);
    }
  }

  /** 单击交互：直接转发至当前激活场景 */
  public handleSingleClick(clientX: number, clientY: number): void {
    const pt = this.mapPointer(clientX, clientY);
    if (this.activeScene === 'feed') {
      this.feedScene.handleClick(pt.x, pt.y);
    } else {
      this.detailScene.handleClick(pt.x, pt.y);
    }
  }

  public getViewportTransform(): ViewportTransform {
    return this.transform;
  }

  private mapPointer(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return clientToLogical(clientX, clientY, rect, this.transform);
  }

  private readonly loop = (timestamp: number): void => {
    if (!this.running) return;
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.max(0, Math.min(rawDt, 0.05));

    if (this.activeScene === 'feed') {
      this.feedScene.update(dt);
    } else {
      this.detailScene.update(dt);
    }

    this.renderFrame();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private renderFrame(): void {
    const dpr = this.canvas.width / Math.max(1, this.transform.cssWidth);
    const ctx = this.ctx;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 宽屏外围柔和午夜暗色铺底，使 720x1560 居中竖屏无缝融接
    ctx.fillStyle = '#0B0718';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // 映射至 720x1560 逻辑坐标系（高 DPR 清晰渲染）
    ctx.setTransform(
      this.transform.scale * dpr,
      0,
      0,
      this.transform.scale * dpr,
      this.transform.offsetX * dpr,
      this.transform.offsetY * dpr,
    );

    // 裁剪至逻辑竖屏区域
    ctx.beginPath();
    ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.clip();

    if (this.activeScene === 'feed') {
      this.feedScene.render(ctx);
    } else {
      this.detailScene.render(ctx);
    }

    ctx.restore();
  }

  private syncDocumentState(): void {
    if (typeof document === 'undefined' || !document.body) return;
    const unlocked = this.storage.getUnlockedEndings();
    const ds = document.body.dataset;
    ds.scene = this.activeScene;
    ds.mode = this.activeScene === 'feed' ? this.feedScene.getPhase() : this.detailScene.getMode();
    ds.node =
      this.activeScene === 'feed'
        ? FEED_START_NODE_ID
        : this.detailScene.getMode() === 'story'
          ? this.detailScene.getCurrentNodeId()
          : this.detailScene.getCurrentEndingId();
    ds.unlocked = `${unlocked.length}/${ENDING_LIST.length}`;
    ds.muted = String(this.audio.isMuted());
    ds.state =
      this.activeScene === 'detail' && this.detailScene.getMode() === 'ending'
        ? 'gameover'
        : 'playing';
  }
}
