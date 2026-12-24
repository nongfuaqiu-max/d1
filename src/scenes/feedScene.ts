/**
 * Feed 场景：开局第一幕「3 秒高能抉择」
 * 零开始菜单！首帧直接进入午夜走廊贴脸遇险，心跳红光 + 3 秒倒计时 + 两大号抉择按钮；
 * 玩家单击即触发戏剧性镜头推近、微震、粒子特效与角色动态反馈，并平滑切入 Detail 完整剧情场景。
 */

import type { AudioAdapter } from '../adapters/audio';
import type { StorageAdapter } from '../adapters/storage';
import {
  ENDING_LIST,
  FEED_START_NODE_ID,
  STORY_NODES,
  resolveNodeChoice,
  type ChoiceResolution,
  type StageActor,
} from '../data/story';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, UI_RECTS, hitTestRect } from '../engine/layout';
import {
  ParticlePool,
  drawBackdrop,
  drawChoiceButton,
  drawDialogueBubble,
  drawEggyActor,
  drawHeartbeatVignette,
  drawTimerBar,
  drawTopHud,
} from '../render/eggyRenderer';

export interface FeedSceneCallbacks {
  onEnterDetailNode: (nextNodeId: string) => void;
  onOpenGallery: () => void;
  onStateChange: () => void;
}

export class FeedScene {
  private readonly node = STORY_NODES[FEED_START_NODE_ID];
  private readonly particles = new ParticlePool();

  private elapsed = 0;
  private remaining = this.node.timerSeconds;
  private resolution: ChoiceResolution | null = null;
  private feedbackTimer = 0;
  private readonly feedbackDuration = 0.95;

  private camZoom = this.node.cameraZoom;
  private targetZoom = this.node.cameraZoom;
  private shakeTrauma = 0;
  private flashAlpha = 0;
  private jigglePulse = 0;

  private hoveredId: string | null = null;
  private selectedIdx: 0 | 1 | null = null;
  private heartbeatTick = 0;

  constructor(
    private readonly audio: AudioAdapter,
    private readonly storage: StorageAdapter,
    private readonly callbacks: FeedSceneCallbacks,
  ) {}

  public reset(): void {
    this.elapsed = 0;
    this.remaining = this.node.timerSeconds;
    this.resolution = null;
    this.feedbackTimer = 0;
    this.camZoom = this.node.cameraZoom;
    this.targetZoom = this.node.cameraZoom;
    this.shakeTrauma = 0.28; // 开局瞬间贴脸微震冲击
    this.flashAlpha = 0.25;
    this.jigglePulse = 1;
    this.hoveredId = null;
    this.selectedIdx = null;
    this.heartbeatTick = 0;
    this.particles.clear();
    this.audio.play('heartbeat');
    this.callbacks.onStateChange();
  }

  public getPhase(): 'choosing' | 'feedback' {
    return this.resolution ? 'feedback' : 'choosing';
  }

  public getRemaining(): number {
    return this.remaining;
  }

  public update(dt: number): void {
    this.elapsed += dt;
    this.particles.update(dt);

    // 弹性镜头与衰减微震
    this.camZoom += (this.targetZoom - this.camZoom) * Math.min(1, dt * 7);
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.8);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.6);
    this.jigglePulse = Math.max(0, this.jigglePulse - dt * 3.8);

    if (!this.resolution) {
      this.remaining = Math.max(0, this.remaining - dt);
      this.heartbeatTick += dt;
      if (this.heartbeatTick >= 0.72) {
        this.heartbeatTick = 0;
        this.audio.play('heartbeat');
      }
      // 3 秒倒计时结束自动触发惊险默认分支
      if (this.remaining <= 0) {
        this.triggerChoice(null);
      }
    } else {
      this.feedbackTimer += dt;
      if (this.feedbackTimer >= this.feedbackDuration) {
        const nextId = this.resolution.nextNodeId ?? 'node_2a_ferris';
        this.callbacks.onEnterDetailNode(nextId);
      }
    }
  }

  public handlePointerMove(x: number, y: number): void {
    if (hitTestRect(x, y, UI_RECTS.muteButton)) {
      this.hoveredId = 'mute';
      return;
    }
    if (hitTestRect(x, y, UI_RECTS.galleryButton)) {
      this.hoveredId = 'gallery';
      return;
    }
    if (!this.resolution) {
      if (hitTestRect(x, y, UI_RECTS.choiceButtons[0])) {
        this.hoveredId = 'choice_0';
        return;
      }
      if (hitTestRect(x, y, UI_RECTS.choiceButtons[1])) {
        this.hoveredId = 'choice_1';
        return;
      }
    }
    this.hoveredId = null;
  }

  /** 单击交互入口（严禁双击/长按/滑动） */
  public handleClick(x: number, y: number): void {
    if (hitTestRect(x, y, UI_RECTS.muteButton)) {
      const muted = this.audio.toggleMute();
      this.storage.setMuted(muted);
      if (!muted) this.audio.play('click');
      this.callbacks.onStateChange();
      return;
    }

    if (hitTestRect(x, y, UI_RECTS.galleryButton)) {
      this.audio.play('click');
      this.callbacks.onOpenGallery();
      return;
    }

    if (this.resolution) {
      // 反馈演出期间允许玩家再次单击立即快进切入下一幕
      if (this.feedbackTimer > 0.25) {
        const nextId = this.resolution.nextNodeId ?? 'node_2a_ferris';
        this.callbacks.onEnterDetailNode(nextId);
      }
      return;
    }

    if (hitTestRect(x, y, UI_RECTS.choiceButtons[0])) {
      this.triggerChoice(0);
    } else if (hitTestRect(x, y, UI_RECTS.choiceButtons[1])) {
      this.triggerChoice(1);
    }
  }

  private triggerChoice(choiceIndex: 0 | 1 | null): void {
    const res = resolveNodeChoice(this.node.id, choiceIndex);
    this.resolution = res;
    this.selectedIdx = choiceIndex ?? this.node.defaultChoiceIndex;
    this.feedbackTimer = 0;
    this.targetZoom = res.option.feedbackZoom;
    this.shakeTrauma = Math.min(1, res.option.feedbackShake / 18);
    this.flashAlpha = 0.45;
    this.jigglePulse = 1;

    this.audio.play(res.timedOut ? 'timeout' : 'click');
    this.audio.play(res.option.feedbackSfx);

    // 在舞台中央爆发主题粒子（咸鱼/星光/火花）
    this.particles.burst(340, 560, res.option.feedbackBurst, 28);
    this.callbacks.onStateChange();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const urgentRatio = this.resolution
      ? 0
      : Math.max(0, 1 - this.remaining / this.node.timerSeconds);
    const shakeMag = this.shakeTrauma * this.shakeTrauma * 18;
    const shakeX = shakeMag > 0.1 ? (Math.sin(this.elapsed * 67) * shakeMag) : 0;
    const shakeY = shakeMag > 0.1 ? (Math.cos(this.elapsed * 53) * shakeMag) : 0;

    // 1. 电影运镜层（背景 + 角色动态演出）
    ctx.save();
    ctx.translate(LOGICAL_WIDTH * 0.5 + shakeX, LOGICAL_HEIGHT * 0.42 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.42);

    drawBackdrop(ctx, this.node.backdrop, this.elapsed);

    // 绘制开局角色：追捕者逼近 + 超大蛋小黄
    for (const baseActor of this.node.actors) {
      const actor = this.animateFeedActor(baseActor);
      drawEggyActor(ctx, actor, this.elapsed, this.jigglePulse);
    }

    this.particles.draw(ctx);
    ctx.restore();

    // 2. 心跳红光暗角 + 冲击白闪
    drawHeartbeatVignette(ctx, this.node.heartbeatIntensity, this.elapsed, urgentRatio);
    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 248, 220, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }

    // 3. 顶部安全区 HUD
    const unlockedCount = this.storage.getUnlockedEndings().length;
    drawTopHud(
      ctx,
      this.audio.isMuted(),
      unlockedCount,
      ENDING_LIST.length,
      this.node.chapterTitle,
      this.hoveredId,
    );

    // 4. 对话气泡（开局惊险台词 / 选择后高能戏剧反馈）
    if (this.resolution) {
      drawDialogueBubble(
        ctx,
        this.resolution.timedOut ? '3秒超时！' : this.resolution.option.feedbackSpeaker,
        this.resolution.timedOut ? '#FF4D6D' : '#FFE066',
        this.resolution.feedbackText,
        true,
      );
    } else {
      drawDialogueBubble(
        ctx,
        this.node.speaker,
        this.node.speakerColor,
        this.node.dialogue,
        false,
      );
    }

    // 5. 紧迫 3 秒倒计时条
    drawTimerBar(ctx, this.remaining, this.node.timerSeconds, this.elapsed);

    // 6. 两大号抉择按钮（严格在安全区内）
    for (let i = 0; i < 2; i++) {
      const idx = i as 0 | 1;
      const rect = UI_RECTS.choiceButtons[idx];
      drawChoiceButton(
        ctx,
        rect,
        idx,
        this.node.choices[idx],
        this.hoveredId === `choice_${idx}`,
        this.selectedIdx === idx,
        this.selectedIdx === idx,
      );
    }
  }

  private animateFeedActor(actor: StageActor): StageActor {
    const progress = 1 - this.remaining / this.node.timerSeconds;
    if (actor.id === 'hunter') {
      // 倒计时推进时追捕者逐步逼近放大，压迫感拉满！
      const approach = this.resolution
        ? this.selectedIdx === 1
          ? -38 // 被咸鱼棒砸退！
          : 26
        : progress * 28;
      return {
        ...actor,
        x: actor.x - approach,
        y: actor.y + (this.resolution ? 0 : progress * 16),
        scale: actor.scale + (this.resolution ? 0 : progress * 0.1),
        expression:
          this.resolution && this.selectedIdx === 1 ? 'panic' : actor.expression,
        tremble: this.resolution && this.selectedIdx === 1 ? 6 : actor.tremble,
      };
    }

    if (actor.id === 'yellow') {
      if (this.resolution) {
        return {
          ...actor,
          x: this.selectedIdx === 0 ? actor.x - this.feedbackTimer * 80 : actor.x + 26,
          expression: this.selectedIdx === 1 ? 'smug' : 'sweat',
          prop: this.selectedIdx === 1 ? 'salted_fish' : 'none',
          tremble: 0,
        };
      }
      return {
        ...actor,
        tremble: (actor.tremble ?? 3) + progress * 3.5,
      };
    }

    return actor;
  }
}
