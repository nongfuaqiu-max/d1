/**
 * Detail 场景：承接开局抉择，完整体验第 2~5 幕多分支微剧场、5 种差异化结局卡片与结局图鉴。
 * 全程绘制在全屏 Canvas 2D 上，仅使用单击交互。
 */

import type { AudioAdapter } from '../adapters/audio';
import type { StorageAdapter } from '../adapters/storage';
import {
  ENDINGS,
  ENDING_LIST,
  STORY_NODES,
  resolveNodeChoice,
  type ChoiceResolution,
  type EndingConfig,
  type EndingId,
  type StoryNode,
} from '../data/story';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, UI_RECTS, hitTestRect } from '../engine/layout';
import {
  ParticlePool,
  drawActionButton,
  drawBackdrop,
  drawChoiceButton,
  drawDialogueBubble,
  drawEggyActor,
  drawEndingCard,
  drawEndingGallery,
  drawHeartbeatVignette,
  drawTimerBar,
  drawTopHud,
} from '../render/eggyRenderer';

export type DetailMode = 'story' | 'ending' | 'gallery';

export interface DetailSceneCallbacks {
  onRestartFeed: () => void;
  onStateChange: () => void;
}

export class DetailScene {
  private readonly particles = new ParticlePool();

  private mode: DetailMode = 'story';
  private previousModeBeforeGallery: 'story' | 'ending' | 'feed' = 'story';
  private currentNode: StoryNode = STORY_NODES.node_2a_ferris;
  private currentEnding: EndingConfig = ENDINGS.dawn;
  private isNewEndingUnlock = false;

  private elapsed = 0;
  private remaining = 5.0;
  private resolution: ChoiceResolution | null = null;
  private feedbackTimer = 0;
  private readonly feedbackDuration = 0.92;

  private camZoom = 1.02;
  private targetZoom = 1.02;
  private shakeTrauma = 0;
  private flashAlpha = 0;
  private jigglePulse = 0;
  private endingBurstTick = 0;

  private hoveredId: string | null = null;
  private selectedIdx: 0 | 1 | null = null;

  constructor(
    private readonly audio: AudioAdapter,
    private readonly storage: StorageAdapter,
    private readonly callbacks: DetailSceneCallbacks,
  ) {}

  public enterNode(nodeId: string): void {
    const node = STORY_NODES[nodeId] ?? STORY_NODES.node_2a_ferris;
    this.mode = 'story';
    this.currentNode = node;
    this.resolution = null;
    this.selectedIdx = null;
    this.feedbackTimer = 0;
    this.remaining = node.timerSeconds;
    this.camZoom = node.cameraZoom + 0.08;
    this.targetZoom = node.cameraZoom;
    this.shakeTrauma = 0.22;
    this.flashAlpha = 0.18;
    this.jigglePulse = 0.85;
    this.hoveredId = null;
    this.particles.clear();
    this.callbacks.onStateChange();
  }

  public enterEnding(endingId: EndingId, recordUnlock = true): void {
    const ending = ENDINGS[endingId] ?? ENDINGS.dawn;
    this.mode = 'ending';
    this.currentEnding = ending;
    this.resolution = null;
    this.selectedIdx = null;
    this.hoveredId = null;
    this.camZoom = 1.06;
    this.targetZoom = 1.0;
    this.shakeTrauma = 0.3;
    this.flashAlpha = 0.42;
    this.jigglePulse = 1;
    this.endingBurstTick = 0;

    if (recordUnlock) {
      const alreadyHas = this.storage.hasEnding(ending.id);
      this.isNewEndingUnlock = !alreadyHas;
      this.storage.unlockEnding(ending.id);
    } else {
      this.isNewEndingUnlock = false;
    }

    this.audio.play(ending.sfx);
    this.particles.clear();
    this.particles.burst(330, 440, ending.burstStyle, 36);
    this.callbacks.onStateChange();
  }

  public openGallery(from: 'story' | 'ending' | 'feed'): void {
    this.previousModeBeforeGallery = from;
    this.mode = 'gallery';
    this.hoveredId = null;
    this.callbacks.onStateChange();
  }

  public getMode(): DetailMode {
    return this.mode;
  }

  public getCurrentNodeId(): string {
    return this.currentNode.id;
  }

  public getCurrentEndingId(): EndingId {
    return this.currentEnding.id;
  }

  public update(dt: number): void {
    this.elapsed += dt;
    this.particles.update(dt);

    this.camZoom += (this.targetZoom - this.camZoom) * Math.min(1, dt * 6.5);
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.7);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.5);
    this.jigglePulse = Math.max(0, this.jigglePulse - dt * 3.5);

    if (this.mode === 'story') {
      if (!this.resolution) {
        this.remaining = Math.max(0, this.remaining - dt);
        if (this.remaining <= 0) {
          this.triggerChoice(null);
        }
      } else {
        this.feedbackTimer += dt;
        if (this.feedbackTimer >= this.feedbackDuration) {
          this.advanceAfterFeedback();
        }
      }
    } else if (this.mode === 'ending') {
      this.endingBurstTick += dt;
      if (this.endingBurstTick >= 2.2) {
        this.endingBurstTick = 0;
        this.particles.burst(
          210 + Math.random() * 240,
          300 + Math.random() * 140,
          this.currentEnding.burstStyle,
          14,
        );
      }
    }
  }

  public handlePointerMove(x: number, y: number): void {
    if (this.mode === 'gallery') {
      if (hitTestRect(x, y, UI_RECTS.galleryBackButton)) {
        this.hoveredId = 'back';
        return;
      }
      if (hitTestRect(x, y, UI_RECTS.galleryStartButton)) {
        this.hoveredId = 'gallery_start';
        return;
      }
      for (let i = 0; i < ENDING_LIST.length; i++) {
        const rect = UI_RECTS.galleryCards[i];
        if (rect && hitTestRect(x, y, rect)) {
          this.hoveredId = `ending_${ENDING_LIST[i].id}`;
          return;
        }
      }
      this.hoveredId = null;
      return;
    }

    if (hitTestRect(x, y, UI_RECTS.muteButton)) {
      this.hoveredId = 'mute';
      return;
    }
    if (hitTestRect(x, y, UI_RECTS.galleryButton)) {
      this.hoveredId = 'gallery';
      return;
    }

    if (this.mode === 'story' && !this.resolution) {
      if (hitTestRect(x, y, UI_RECTS.choiceButtons[0])) {
        this.hoveredId = 'choice_0';
        return;
      }
      if (hitTestRect(x, y, UI_RECTS.choiceButtons[1])) {
        this.hoveredId = 'choice_1';
        return;
      }
    }

    if (this.mode === 'ending') {
      if (hitTestRect(x, y, UI_RECTS.endingReplayButton)) {
        this.hoveredId = 'replay';
        return;
      }
      if (hitTestRect(x, y, UI_RECTS.endingGalleryButton)) {
        this.hoveredId = 'ending_gallery';
        return;
      }
    }

    this.hoveredId = null;
  }

  /** 单击交互入口 */
  public handleClick(x: number, y: number): void {
    if (this.mode === 'gallery') {
      if (hitTestRect(x, y, UI_RECTS.galleryBackButton)) {
        this.audio.play('click');
        if (this.previousModeBeforeGallery === 'feed') {
          this.callbacks.onRestartFeed();
        } else {
          this.mode = this.previousModeBeforeGallery;
          this.callbacks.onStateChange();
        }
        return;
      }
      if (hitTestRect(x, y, UI_RECTS.galleryStartButton)) {
        this.audio.play('click');
        this.callbacks.onRestartFeed();
        return;
      }
      const unlockedIds = this.storage.getUnlockedEndings();
      for (let i = 0; i < ENDING_LIST.length; i++) {
        const rect = UI_RECTS.galleryCards[i];
        const ending = ENDING_LIST[i];
        if (rect && hitTestRect(x, y, rect) && unlockedIds.includes(ending.id)) {
          this.audio.play('click');
          this.enterEnding(ending.id, false);
          return;
        }
      }
      return;
    }

    // 顶部静音与图鉴入口
    if (hitTestRect(x, y, UI_RECTS.muteButton)) {
      const muted = this.audio.toggleMute();
      this.storage.setMuted(muted);
      if (!muted) this.audio.play('click');
      this.callbacks.onStateChange();
      return;
    }

    if (hitTestRect(x, y, UI_RECTS.galleryButton)) {
      this.audio.play('click');
      this.openGallery(this.mode);
      return;
    }

    if (this.mode === 'story') {
      if (this.resolution) {
        if (this.feedbackTimer > 0.22) {
          this.advanceAfterFeedback();
        }
        return;
      }
      if (hitTestRect(x, y, UI_RECTS.choiceButtons[0])) {
        this.triggerChoice(0);
      } else if (hitTestRect(x, y, UI_RECTS.choiceButtons[1])) {
        this.triggerChoice(1);
      }
      return;
    }

    if (this.mode === 'ending') {
      if (hitTestRect(x, y, UI_RECTS.endingReplayButton)) {
        this.audio.play('click');
        this.callbacks.onRestartFeed();
      } else if (hitTestRect(x, y, UI_RECTS.endingGalleryButton)) {
        this.audio.play('click');
        this.openGallery('ending');
      }
    }
  }

  private triggerChoice(choiceIndex: 0 | 1 | null): void {
    const res = resolveNodeChoice(this.currentNode.id, choiceIndex);
    this.resolution = res;
    this.selectedIdx = choiceIndex ?? this.currentNode.defaultChoiceIndex;
    this.feedbackTimer = 0;
    this.targetZoom = res.option.feedbackZoom;
    this.shakeTrauma = Math.min(1, res.option.feedbackShake / 18);
    this.flashAlpha = 0.4;
    this.jigglePulse = 1;

    this.audio.play(res.timedOut ? 'timeout' : 'click');
    this.audio.play(res.option.feedbackSfx);
    this.particles.burst(330, 560, res.option.feedbackBurst, 28);
    this.callbacks.onStateChange();
  }

  private advanceAfterFeedback(): void {
    if (!this.resolution) return;
    const { nextNodeId, endingId } = this.resolution;
    if (endingId) {
      this.enterEnding(endingId, true);
    } else if (nextNodeId) {
      this.enterNode(nextNodeId);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const unlockedIds = this.storage.getUnlockedEndings();

    if (this.mode === 'gallery') {
      drawEndingGallery(ctx, unlockedIds, this.hoveredId, this.elapsed);
      return;
    }

    const shakeMag = this.shakeTrauma * this.shakeTrauma * 18;
    const shakeX = shakeMag > 0.1 ? Math.sin(this.elapsed * 67) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? Math.cos(this.elapsed * 53) * shakeMag : 0;

    if (this.mode === 'ending') {
      ctx.save();
      ctx.translate(LOGICAL_WIDTH * 0.5 + shakeX, LOGICAL_HEIGHT * 0.36 + shakeY);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.36);

      drawBackdrop(ctx, this.currentEnding.backdrop, this.elapsed);
      for (const actor of this.currentEnding.actors) {
        drawEggyActor(ctx, actor, this.elapsed, this.jigglePulse);
      }
      this.particles.draw(ctx);
      ctx.restore();

      if (this.flashAlpha > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 250, 224, ${this.flashAlpha})`;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        ctx.restore();
      }

      drawTopHud(
        ctx,
        this.audio.isMuted(),
        unlockedIds.length,
        ENDING_LIST.length,
        `结局解锁 · #${this.currentEnding.order}`,
        this.hoveredId,
      );

      drawEndingCard(
        ctx,
        this.currentEnding,
        unlockedIds.length,
        ENDING_LIST.length,
        this.isNewEndingUnlock,
      );

      drawActionButton(
        ctx,
        UI_RECTS.endingReplayButton,
        '再来一局 · 换条路线',
        'primary',
        this.hoveredId === 'replay',
      );
      drawActionButton(
        ctx,
        UI_RECTS.endingGalleryButton,
        `查看结局图鉴 (${unlockedIds.length}/${ENDING_LIST.length})`,
        'secondary',
        this.hoveredId === 'ending_gallery',
      );
      return;
    }

    // Story mode (Acts 2~5)
    const urgentRatio = this.resolution
      ? 0
      : Math.max(0, 1 - this.remaining / this.currentNode.timerSeconds);

    ctx.save();
    ctx.translate(LOGICAL_WIDTH * 0.5 + shakeX, LOGICAL_HEIGHT * 0.42 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.42);

    drawBackdrop(ctx, this.currentNode.backdrop, this.elapsed);
    for (const actor of this.currentNode.actors) {
      drawEggyActor(ctx, actor, this.elapsed, this.jigglePulse);
    }
    this.particles.draw(ctx);
    ctx.restore();

    drawHeartbeatVignette(
      ctx,
      this.currentNode.heartbeatIntensity,
      this.elapsed,
      urgentRatio * 0.75,
    );

    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 248, 220, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }

    drawTopHud(
      ctx,
      this.audio.isMuted(),
      unlockedIds.length,
      ENDING_LIST.length,
      this.currentNode.chapterTitle,
      this.hoveredId,
    );

    if (this.resolution) {
      drawDialogueBubble(
        ctx,
        this.resolution.timedOut ? '惊险触发！' : this.resolution.option.feedbackSpeaker,
        this.resolution.timedOut ? '#FF4D6D' : '#FFE066',
        this.resolution.feedbackText,
        true,
      );
    } else {
      drawDialogueBubble(
        ctx,
        this.currentNode.speaker,
        this.currentNode.speakerColor,
        this.currentNode.dialogue,
        false,
      );
    }

    drawTimerBar(ctx, this.remaining, this.currentNode.timerSeconds, this.elapsed);

    for (let i = 0; i < 2; i++) {
      const idx = i as 0 | 1;
      drawChoiceButton(
        ctx,
        UI_RECTS.choiceButtons[idx],
        idx,
        this.currentNode.choices[idx],
        this.hoveredId === `choice_${idx}`,
        this.selectedIdx === idx,
        this.selectedIdx === idx,
      );
    }
  }
}
