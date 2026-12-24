/**
 * 《蛋仔惊魂夜：3秒抉择》完整剧本与分支配置
 * 结构完全数据驱动，方便后续直接修改台词、选项、角色站位与结局卡片。
 */

import type { SfxName } from '../adapters/audio';

export type EggyCharacterId =
  | 'yellow'
  | 'blue'
  | 'red'
  | 'pink'
  | 'hunter'
  | 'hunter_unmasked'
  | 'golden';

export type EggyExpression =
  | 'panic'
  | 'blink'
  | 'sweat'
  | 'starry'
  | 'smug'
  | 'sad'
  | 'corrupted';

export type EggyProp = 'none' | 'salted_fish' | 'lantern' | 'candy' | 'key' | 'crown';

export type BackdropTheme =
  | 'corridor'
  | 'ferris'
  | 'alley'
  | 'carousel'
  | 'mirror'
  | 'arena'
  | 'gate'
  | 'secret'
  | 'vault'
  | 'clocktower'
  | 'ending_dawn'
  | 'ending_fish'
  | 'ending_warm'
  | 'ending_dark'
  | 'ending_gold';

export type EndingId =
  | 'dawn'
  | 'salted_fish'
  | 'redemption'
  | 'eternal_park'
  | 'golden_egg';

export interface StageActor {
  id: EggyCharacterId;
  /** 舞台逻辑位置（基于 720x1560，主视觉聚焦在 x: 120~560, y: 340~790） */
  x: number;
  y: number;
  scale: number;
  expression: EggyExpression;
  prop?: EggyProp;
  facing?: 1 | -1;
  bounceSpeed?: number;
  tremble?: number;
  glowColor?: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  sublabel: string;
  accent: 'gold' | 'crimson' | 'cyan' | 'pink' | 'violet';
  feedbackText: string;
  feedbackSpeaker: string;
  feedbackSfx: SfxName;
  feedbackZoom: number;
  feedbackShake: number;
  feedbackBurst: 'sparks' | 'fish' | 'hearts' | 'shadow' | 'gold' | 'stars';
  nextNodeId?: string;
  endingId?: EndingId;
}

export interface StoryNode {
  id: string;
  stepNumber: number;
  chapterTitle: string;
  backdrop: BackdropTheme;
  speaker: string;
  speakerColor: string;
  dialogue: string;
  timerSeconds: number;
  /** 心跳暗角强度 0~1 */
  heartbeatIntensity: number;
  /** 镜头呼吸基础缩放 */
  cameraZoom: number;
  actors: StageActor[];
  choices: [ChoiceOption, ChoiceOption];
  /** 超时未选时自动触发的惊险默认分支索引 */
  defaultChoiceIndex: 0 | 1;
  timeoutFeedbackText: string;
}

export interface EndingConfig {
  id: EndingId;
  order: number;
  category: string;
  title: string;
  funTitle: string;
  summary: string;
  hint: string;
  accentColor: string;
  secondaryColor: string;
  backdrop: BackdropTheme;
  sfx: SfxName;
  burstStyle: 'gold' | 'fish' | 'hearts' | 'shadow' | 'stars';
  actors: StageActor[];
}

export const FEED_START_NODE_ID = 'feed_corridor';

export const STORY_NODES: Record<string, StoryNode> = {
  feed_corridor: {
    id: 'feed_corridor',
    stepNumber: 1,
    chapterTitle: '第 1 幕 · 午夜走廊',
    backdrop: 'corridor',
    speaker: '蛋小黄',
    speakerColor: '#FFB800',
    dialogue: '救命！午夜钟声刚响，黑影追捕者就在拐角贴脸了——3秒抉择！',
    timerSeconds: 3.0,
    heartbeatIntensity: 0.92,
    cameraZoom: 1.03,
    actors: [
      {
        id: 'hunter',
        x: 472,
        y: 446,
        scale: 1.16,
        expression: 'corrupted',
        prop: 'lantern',
        facing: -1,
        bounceSpeed: 2.0,
        tremble: 0.8,
        glowColor: '#A855F7',
      },
      {
        id: 'yellow',
        x: 244,
        y: 626,
        scale: 1.48,
        expression: 'panic',
        facing: 1,
        bounceSpeed: 5.4,
        tremble: 4.2,
      },
    ],
    choices: [
      {
        id: 'hide_ferris',
        label: '躲进发光摩天轮',
        sublabel: '圆滚滚飞扑潜行 · 寻找队友',
        accent: 'cyan',
        feedbackText: '蛋小黄原地缩成球，嗖地一声滚进了发光摩天轮车厢！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'whoosh',
        feedbackZoom: 1.14,
        feedbackShake: 10,
        feedbackBurst: 'stars',
        nextNodeId: 'node_2a_ferris',
      },
      {
        id: 'throw_fish',
        label: '扔出咸鱼棒反击',
        sublabel: '掏出祖传大咸鱼 · 高能硬刚',
        accent: 'crimson',
        feedbackText: '啪叽！一条自带光环的大咸鱼精准糊在追捕者面具上！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'impact',
        feedbackZoom: 1.16,
        feedbackShake: 18,
        feedbackBurst: 'fish',
        nextNodeId: 'node_2b_alley',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '超时失措！蛋小黄吓得原地一滚，惊险跌进了摩天轮车厢！',
  },

  node_2a_ferris: {
    id: 'node_2a_ferris',
    stepNumber: 2,
    chapterTitle: '第 2 幕 · 霓虹摩天轮',
    backdrop: 'ferris',
    speaker: '蛋小蓝',
    speakerColor: '#38BDF8',
    dialogue: '嘘！追捕者在下面剪动力线，蛋小红和小粉被困在广场了！',
    timerSeconds: 5.0,
    heartbeatIntensity: 0.62,
    cameraZoom: 1.02,
    actors: [
      {
        id: 'blue',
        x: 422,
        y: 556,
        scale: 1.28,
        expression: 'smug',
        facing: -1,
        bounceSpeed: 3.1,
      },
      {
        id: 'yellow',
        x: 214,
        y: 622,
        scale: 1.38,
        expression: 'sweat',
        facing: 1,
        bounceSpeed: 4.0,
        tremble: 1.8,
      },
    ],
    choices: [
      {
        id: 'zip_down',
        label: '拉紧急制动滑下救人',
        sublabel: '冲向旋转木马汇合六小只',
        accent: 'gold',
        feedbackText: '咔哒！蛋小黄和蛋小蓝顺着发光缆绳帅气滑降广场！',
        feedbackSpeaker: '蛋小蓝',
        feedbackSfx: 'whoosh',
        feedbackZoom: 1.12,
        feedbackShake: 12,
        feedbackBurst: 'sparks',
        nextNodeId: 'node_3a_carousel',
      },
      {
        id: 'spotlight_hunter',
        label: '开顶灯直照追捕者面具',
        sublabel: '强光逼退黑雾 · 探查异常',
        accent: 'violet',
        feedbackText: '强光扫过！追捕者面具下竟闪过一道熟悉又落寞的微光！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'mystery',
        feedbackZoom: 1.15,
        feedbackShake: 9,
        feedbackBurst: 'stars',
        nextNodeId: 'node_3b_mirror',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '车厢突然猛晃！两人顺着滑轨一路弹跳冲向了旋转木马！',
  },

  node_2b_alley: {
    id: 'node_2b_alley',
    stepNumber: 2,
    chapterTitle: '第 2 幕 · 咸鱼奇袭巷',
    backdrop: 'alley',
    speaker: '蛋小红',
    speakerColor: '#FF5C6C',
    dialogue: '干得漂亮小黄！趁他面具被打歪，咱是双蛋反杀还是盯紧裂缝？',
    timerSeconds: 5.0,
    heartbeatIntensity: 0.68,
    cameraZoom: 1.04,
    actors: [
      {
        id: 'red',
        x: 432,
        y: 564,
        scale: 1.34,
        expression: 'smug',
        prop: 'salted_fish',
        facing: -1,
        bounceSpeed: 4.4,
      },
      {
        id: 'yellow',
        x: 206,
        y: 626,
        scale: 1.36,
        expression: 'starry',
        facing: 1,
        bounceSpeed: 4.8,
      },
    ],
    choices: [
      {
        id: 'double_fish',
        label: '双蛋合体！夺回巨型咸鱼',
        sublabel: '气场全开 · 正面硬刚追捕者',
        accent: 'crimson',
        feedbackText: '红黄双蛋击掌！两根超级咸鱼当场合成闪耀战神大鱼！',
        feedbackSpeaker: '蛋小红',
        feedbackSfx: 'impact',
        feedbackZoom: 1.16,
        feedbackShake: 16,
        feedbackBurst: 'fish',
        nextNodeId: 'node_3c_arena',
      },
      {
        id: 'peek_mask',
        label: '顺着面具裂缝看他眼睛',
        sublabel: '追捕者似乎在发抖？揭开疑点',
        accent: 'pink',
        feedbackText: '面具裂缝后不是怪物，竟是一双含着泪光的圆圆蛋仔眼！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'mystery',
        feedbackZoom: 1.14,
        feedbackShake: 8,
        feedbackBurst: 'hearts',
        nextNodeId: 'node_3b_mirror',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '蛋小红等不及啦，一把扛起小黄冲向中央广场开团！',
  },

  node_3a_carousel: {
    id: 'node_3a_carousel',
    stepNumber: 3,
    chapterTitle: '第 3 幕 · 旋转木马',
    backdrop: 'carousel',
    speaker: '蛋小粉',
    speakerColor: '#FF85B3',
    dialogue: '小黄快来！电闸钥匙卡在木马顶上，地上还有张发光的旧合影！',
    timerSeconds: 5.0,
    heartbeatIntensity: 0.72,
    cameraZoom: 1.02,
    actors: [
      {
        id: 'blue',
        x: 472,
        y: 526,
        scale: 1.06,
        expression: 'sweat',
        facing: -1,
        bounceSpeed: 3.4,
      },
      {
        id: 'pink',
        x: 344,
        y: 590,
        scale: 1.24,
        expression: 'panic',
        prop: 'key',
        facing: -1,
        bounceSpeed: 4.2,
        tremble: 2.0,
      },
      {
        id: 'yellow',
        x: 184,
        y: 632,
        scale: 1.32,
        expression: 'blink',
        facing: 1,
        bounceSpeed: 3.8,
      },
    ],
    choices: [
      {
        id: 'grab_key',
        label: '叠罗汉抢钥匙冲向电闸',
        sublabel: '三蛋合力启动黎明大门',
        accent: 'gold',
        feedbackText: '一二三起跳！蛋小黄顶着小蓝和小粉一把抓住了电闸金钥匙！',
        feedbackSpeaker: '蛋小粉',
        feedbackSfx: 'whoosh',
        feedbackZoom: 1.14,
        feedbackShake: 12,
        feedbackBurst: 'gold',
        nextNodeId: 'node_4a_gate',
      },
      {
        id: 'pickup_photo',
        label: '拾起褪色的六小只合影',
        sublabel: '照片角落多了一只黑色蛋仔…',
        accent: 'pink',
        feedbackText: '背面写着：「永远的游乐园守护蛋」——追捕者就是当年失散的伙伴！',
        feedbackSpeaker: '蛋小粉',
        feedbackSfx: 'mystery',
        feedbackZoom: 1.12,
        feedbackShake: 7,
        feedbackBurst: 'hearts',
        nextNodeId: 'node_4b_secret',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '警报拉响！小粉把钥匙塞进小黄手里，大家狂奔向出口大门！',
  },

  node_3b_mirror: {
    id: 'node_3b_mirror',
    stepNumber: 3,
    chapterTitle: '第 3 幕 · 碎镜迷宫',
    backdrop: 'mirror',
    speaker: '神秘追捕者',
    speakerColor: '#C084FC',
    dialogue: '面具出现裂痕……「你们，也忘了曾约好一起看日出的游乐园吗？」',
    timerSeconds: 5.0,
    heartbeatIntensity: 0.78,
    cameraZoom: 1.05,
    actors: [
      {
        id: 'hunter',
        x: 420,
        y: 520,
        scale: 1.24,
        expression: 'sad',
        prop: 'lantern',
        facing: -1,
        bounceSpeed: 1.8,
        glowColor: '#C084FC',
      },
      {
        id: 'pink',
        x: 158,
        y: 626,
        scale: 1.1,
        expression: 'sweat',
        prop: 'candy',
        facing: 1,
        bounceSpeed: 3.4,
      },
      {
        id: 'yellow',
        x: 274,
        y: 642,
        scale: 1.32,
        expression: 'panic',
        facing: 1,
        bounceSpeed: 3.8,
        tremble: 1.5,
      },
    ],
    choices: [
      {
        id: 'give_candy',
        label: '递出小粉的暖心彩虹糖',
        sublabel: '温柔回应 · 唤醒他的记忆',
        accent: 'pink',
        feedbackText: '追捕者愣住了，指尖轻轻碰到了那颗发着暖光的彩虹糖……',
        feedbackSpeaker: '蛋小粉',
        feedbackSfx: 'mystery',
        feedbackZoom: 1.13,
        feedbackShake: 5,
        feedbackBurst: 'hearts',
        nextNodeId: 'node_4b_secret',
      },
      {
        id: 'touch_gold_rune',
        label: '触碰迷宫中央神秘金纹',
        sublabel: '解开游乐园百年前的封印',
        accent: 'gold',
        feedbackText: '轰隆！镜面纷纷化作金粉，脚下浮现通往传说圣坛的星光阶梯！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'victory',
        feedbackZoom: 1.15,
        feedbackShake: 14,
        feedbackBurst: 'gold',
        nextNodeId: 'node_4d_vault',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '蛋小粉鼓起勇气把彩虹糖滚到追捕者脚边，黑雾瞬间散了一半！',
  },

  node_3c_arena: {
    id: 'node_3c_arena',
    stepNumber: 3,
    chapterTitle: '第 3 幕 · 广场决战',
    backdrop: 'arena',
    speaker: '蛋小红',
    speakerColor: '#FF5C6C',
    dialogue: '咸鱼大招蓄力 100%！小黄，正前方是追捕者，喷泉下藏着黄金暗门！',
    timerSeconds: 5.0,
    heartbeatIntensity: 0.7,
    cameraZoom: 1.04,
    actors: [
      {
        id: 'hunter',
        x: 478,
        y: 486,
        scale: 1.08,
        expression: 'panic',
        facing: -1,
        bounceSpeed: 3.5,
        tremble: 3.2,
        glowColor: '#F43F5E',
      },
      {
        id: 'red',
        x: 332,
        y: 602,
        scale: 1.24,
        expression: 'smug',
        prop: 'salted_fish',
        facing: 1,
        bounceSpeed: 4.8,
      },
      {
        id: 'yellow',
        x: 194,
        y: 636,
        scale: 1.38,
        expression: 'smug',
        prop: 'salted_fish',
        facing: 1,
        bounceSpeed: 5.0,
      },
    ],
    choices: [
      {
        id: 'spiral_fish',
        label: '发动【咸鱼螺旋拍】正面刚',
        sublabel: '燃爆全场 · 把惊魂夜打成派对',
        accent: 'crimson',
        feedbackText: '旋转！跳跃！漫天咸鱼剑气把追捕者逼到了聚光灯正中央！',
        feedbackSpeaker: '蛋小红',
        feedbackSfx: 'impact',
        feedbackZoom: 1.18,
        feedbackShake: 18,
        feedbackBurst: 'fish',
        nextNodeId: 'node_4c_clash',
      },
      {
        id: 'smash_fountain',
        label: '一鱼轰开喷泉黄金暗门',
        sublabel: '发现惊魂夜隐藏彩蛋密室',
        accent: 'gold',
        feedbackText: '哐当！喷泉底部弹开金色星门，耀眼金光瞬间照亮整个午夜广场！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'victory',
        feedbackZoom: 1.16,
        feedbackShake: 16,
        feedbackBurst: 'gold',
        nextNodeId: 'node_4d_vault',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '咸鱼蓄力溢出了！蛋小黄和蛋小红不由分说旋转冲锋！',
  },

  node_4a_gate: {
    id: 'node_4a_gate',
    stepNumber: 4,
    chapterTitle: '第 4 幕 · 黎明大门',
    backdrop: 'gate',
    speaker: '蛋小蓝',
    speakerColor: '#38BDF8',
    dialogue: '电闸充能 99%！门缝透出曙光了，但黑雾正在大门外疯狂回卷！',
    timerSeconds: 4.5,
    heartbeatIntensity: 0.85,
    cameraZoom: 1.05,
    actors: [
      {
        id: 'blue',
        x: 468,
        y: 556,
        scale: 1.14,
        expression: 'smug',
        facing: -1,
        bounceSpeed: 4.2,
      },
      {
        id: 'pink',
        x: 344,
        y: 604,
        scale: 1.16,
        expression: 'starry',
        facing: 1,
        bounceSpeed: 4.4,
      },
      {
        id: 'yellow',
        x: 198,
        y: 632,
        scale: 1.38,
        expression: 'sweat',
        prop: 'key',
        facing: 1,
        bounceSpeed: 4.8,
        tremble: 2.0,
      },
    ],
    choices: [
      {
        id: 'roll_out_together',
        label: '全员手拉手滚蛋冲线！',
        sublabel: '迎向第一缕晨光 · 完美逃生',
        accent: 'gold',
        feedbackText: '电闸拉满！六小只滚成一串彩虹蛋冲破大门，晨光漫天倾泻！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'victory',
        feedbackZoom: 1.18,
        feedbackShake: 12,
        feedbackBurst: 'gold',
        endingId: 'dawn',
      },
      {
        id: 'look_back_fog',
        label: '回头踏入钟楼暗影漩涡',
        sublabel: '听见钟楼深处的低语呼唤…',
        accent: 'violet',
        feedbackText: '蛋小黄停住了脚步，午夜钟声再次倒转，将众人卷入钟楼穹顶！',
        feedbackSpeaker: '神秘追捕者',
        feedbackSfx: 'scream',
        feedbackZoom: 1.16,
        feedbackShake: 16,
        feedbackBurst: 'shadow',
        nextNodeId: 'node_5_midnight_bell',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '大门即将闭合！大家齐心一滚，在最后一秒冲出了游乐园！',
  },

  node_4b_secret: {
    id: 'node_4b_secret',
    stepNumber: 4,
    chapterTitle: '第 4 幕 · 面具真相',
    backdrop: 'secret',
    speaker: '蛋小黑（原追捕者）',
    speakerColor: '#A78BFA',
    dialogue: '面具滑落：「对不起……我只是害怕闭园以后，再也没蛋陪我玩了。」',
    timerSeconds: 4.5,
    heartbeatIntensity: 0.45,
    cameraZoom: 1.04,
    actors: [
      {
        id: 'hunter_unmasked',
        x: 428,
        y: 562,
        scale: 1.28,
        expression: 'sad',
        facing: -1,
        bounceSpeed: 2.2,
      },
      {
        id: 'pink',
        x: 164,
        y: 618,
        scale: 1.14,
        expression: 'starry',
        prop: 'candy',
        facing: 1,
        bounceSpeed: 3.4,
      },
      {
        id: 'yellow',
        x: 282,
        y: 636,
        scale: 1.36,
        expression: 'starry',
        facing: 1,
        bounceSpeed: 3.6,
      },
    ],
    choices: [
      {
        id: 'hug_promise',
        label: '拉起他的手：天亮也一起玩！',
        sublabel: '六小只永远不散场 · 温情救赎',
        accent: 'pink',
        feedbackText: '蛋小黄一把抱住蛋小黑，午夜乌云瞬间绽放成漫天烟花！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'victory',
        feedbackZoom: 1.15,
        feedbackShake: 6,
        feedbackBurst: 'hearts',
        endingId: 'redemption',
      },
      {
        id: 'pause_midnight',
        label: '走进钟楼，替他暂停午夜',
        sublabel: '如果永远不天亮，是不是就不孤单？',
        accent: 'violet',
        feedbackText: '钟楼指针开始逆转，紫黑色游园结界缓缓笼罩了整座钟塔……',
        feedbackSpeaker: '蛋小黑（原追捕者）',
        feedbackSfx: 'mystery',
        feedbackZoom: 1.15,
        feedbackShake: 12,
        feedbackBurst: 'shadow',
        nextNodeId: 'node_5_midnight_bell',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '蛋小黄忍不住冲上前给了他一个大大拥抱，黑雾顷刻融化！',
  },

  node_4c_clash: {
    id: 'node_4c_clash',
    stepNumber: 4,
    chapterTitle: '第 4 幕 · 咸鱼巅峰',
    backdrop: 'arena',
    speaker: '神秘追捕者',
    speakerColor: '#C084FC',
    dialogue: '追捕者节节败退：「不可能！这根咸鱼怎么比惊魂夜法则还硬？！」',
    timerSeconds: 4.5,
    heartbeatIntensity: 0.65,
    cameraZoom: 1.07,
    actors: [
      {
        id: 'hunter',
        x: 514,
        y: 468,
        scale: 1.02,
        expression: 'panic',
        facing: -1,
        bounceSpeed: 5.2,
        tremble: 5.0,
        glowColor: '#F59E0B',
      },
      {
        id: 'red',
        x: 396,
        y: 604,
        scale: 1.18,
        expression: 'starry',
        facing: -1,
        bounceSpeed: 5.4,
      },
      {
        id: 'yellow',
        x: 180,
        y: 626,
        scale: 1.38,
        expression: 'smug',
        prop: 'salted_fish',
        facing: 1,
        bounceSpeed: 5.8,
      },
    ],
    choices: [
      {
        id: 'homerun_fish',
        label: '全垒打！一鱼拍飞上月球',
        sublabel: '解锁高能反杀 · 咸鱼战神',
        accent: 'crimson',
        feedbackText: 'DUANG——！！追捕者化作一颗闪烁星星飞向月亮，全场沸腾！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'impact',
        feedbackZoom: 1.2,
        feedbackShake: 22,
        feedbackBurst: 'fish',
        endingId: 'salted_fish',
      },
      {
        id: 'open_exit_escape',
        label: '趁他晕眩，带队友冲向黎明',
        sublabel: '不恋战，全员安全打卡下班',
        accent: 'cyan',
        feedbackText: '蛋小黄拉起蛋小红转身就跑，轻松冲出游乐园迎来金色日出！',
        feedbackSpeaker: '蛋小红',
        feedbackSfx: 'victory',
        feedbackZoom: 1.14,
        feedbackShake: 10,
        feedbackBurst: 'gold',
        endingId: 'dawn',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '咸鱼自动蓄满暴击！蛋小黄一记神龙摆尾直接打出了全垒打！',
  },

  node_4d_vault: {
    id: 'node_4d_vault',
    stepNumber: 4,
    chapterTitle: '第 4 幕 · 金蛋圣坛',
    backdrop: 'vault',
    speaker: '蛋小蓝',
    speakerColor: '#38BDF8',
    dialogue: '天呐！这是游乐园传说中的『奇迹金蛋』共鸣台，正在呼应我们的笑声！',
    timerSeconds: 4.5,
    heartbeatIntensity: 0.4,
    cameraZoom: 1.05,
    actors: [
      {
        id: 'golden',
        x: 454,
        y: 448,
        scale: 1.12,
        expression: 'starry',
        prop: 'crown',
        facing: -1,
        bounceSpeed: 3.0,
        glowColor: '#FDE047',
      },
      {
        id: 'blue',
        x: 344,
        y: 616,
        scale: 1.16,
        expression: 'starry',
        facing: 1,
        bounceSpeed: 4.2,
      },
      {
        id: 'yellow',
        x: 196,
        y: 632,
        scale: 1.38,
        expression: 'starry',
        facing: 1,
        bounceSpeed: 4.6,
      },
    ],
    choices: [
      {
        id: 'summon_golden',
        label: '集齐六小只笑声点亮圣坛！',
        sublabel: '触发隐藏彩蛋 · 金蛋降临',
        accent: 'gold',
        feedbackText: '璀璨金光直冲云霄！传说中的奇迹金蛋正式降临惊魂夜！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'victory',
        feedbackZoom: 1.2,
        feedbackShake: 14,
        feedbackBurst: 'gold',
        endingId: 'golden_egg',
      },
      {
        id: 'enter_bell_shadow',
        label: '触碰圣坛背面的暗影钟摆',
        sublabel: '好奇心拉满 · 踏入终极回响',
        accent: 'violet',
        feedbackText: '暗影钟摆剧烈震荡，众人被瞬间传送到午夜钟楼的最顶端！',
        feedbackSpeaker: '蛋小蓝',
        feedbackSfx: 'mystery',
        feedbackZoom: 1.15,
        feedbackShake: 14,
        feedbackBurst: 'shadow',
        nextNodeId: 'node_5_midnight_bell',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '蛋小黄激动地原地转圈，笑声瞬间激活了整座金蛋圣坛！',
  },

  node_5_midnight_bell: {
    id: 'node_5_midnight_bell',
    stepNumber: 5,
    chapterTitle: '第 5 幕 · 午夜终章',
    backdrop: 'clocktower',
    speaker: '午夜钟楼回响',
    speakerColor: '#C084FC',
    dialogue: '最后 4 秒！戴上面具成为午夜之王，还是用友情击碎永恒黑夜？',
    timerSeconds: 4.0,
    heartbeatIntensity: 0.96,
    cameraZoom: 1.07,
    actors: [
      {
        id: 'hunter',
        x: 458,
        y: 486,
        scale: 1.22,
        expression: 'corrupted',
        prop: 'lantern',
        facing: -1,
        bounceSpeed: 2.2,
        tremble: 2.4,
        glowColor: '#A855F7',
      },
      {
        id: 'yellow',
        x: 222,
        y: 626,
        scale: 1.44,
        expression: 'sweat',
        facing: 1,
        bounceSpeed: 4.8,
        tremble: 3.2,
      },
    ],
    choices: [
      {
        id: 'wear_mask_forever',
        label: '戴上暗影面具：午夜永不落幕',
        sublabel: '全员化身暗夜派对主宰',
        accent: 'violet',
        feedbackText: '午夜十二点永恒定格！六小只眼中同时亮起了神秘紫光……',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'scream',
        feedbackZoom: 1.2,
        feedbackShake: 18,
        feedbackBurst: 'shadow',
        endingId: 'eternal_park',
      },
      {
        id: 'shatter_darkness',
        label: '摘下他的面具：一起回家吧！',
        sublabel: '以蛋仔羁绊终结孤单黑夜',
        accent: 'pink',
        feedbackText: '咔嚓！暗影面具化作暖金星尘，所有蛋仔笑着迎来了新生！',
        feedbackSpeaker: '蛋小黄',
        feedbackSfx: 'victory',
        feedbackZoom: 1.16,
        feedbackShake: 10,
        feedbackBurst: 'hearts',
        endingId: 'redemption',
      },
    ],
    defaultChoiceIndex: 0,
    timeoutFeedbackText: '午夜钟声彻底敲响！紫雾席卷钟楼，永恒游乐园的大门轰然关闭！',
  },
};

export const ENDINGS: Record<EndingId, EndingConfig> = {
  dawn: {
    id: 'dawn',
    order: 1,
    category: '【完美逃生】',
    title: '黎明破晓',
    funTitle: '晨曦带头蛋',
    summary: '第一缕暖金朝阳穿透游乐园铁门，六小只圆满汇合，把惊魂夜变成了早安派对！',
    hint: '线索：躲进摩天轮救出队友，抢到钥匙齐心冲向黎明大门。',
    accentColor: '#FFB800',
    secondaryColor: '#FF7E5F',
    backdrop: 'ending_dawn',
    sfx: 'victory',
    burstStyle: 'gold',
    actors: [
      { id: 'blue', x: 162, y: 500, scale: 1.05, expression: 'starry', facing: 1, bounceSpeed: 4.0 },
      { id: 'pink', x: 478, y: 506, scale: 1.05, expression: 'starry', facing: -1, bounceSpeed: 4.3 },
      { id: 'yellow', x: 318, y: 536, scale: 1.42, expression: 'starry', prop: 'key', facing: 1, bounceSpeed: 4.6 },
    ],
  },
  salted_fish: {
    id: 'salted_fish',
    order: 2,
    category: '【高能反杀】',
    title: '咸鱼战神',
    funTitle: '一鱼定乾坤',
    summary: '没有什么惊魂夜是一根大咸鱼解决不了的！追捕者连夜在月球写下了道歉信。',
    hint: '线索：开局直接扔出咸鱼棒，和蛋小红合体把反击进行到底！',
    accentColor: '#FF4D6D',
    secondaryColor: '#FFB703',
    backdrop: 'ending_fish',
    sfx: 'impact',
    burstStyle: 'fish',
    actors: [
      { id: 'red', x: 472, y: 496, scale: 1.16, expression: 'smug', prop: 'salted_fish', facing: -1, bounceSpeed: 5.0 },
      { id: 'yellow', x: 196, y: 526, scale: 1.38, expression: 'smug', prop: 'salted_fish', facing: 1, bounceSpeed: 5.4 },
    ],
  },
  redemption: {
    id: 'redemption',
    order: 3,
    category: '【温情救赎】',
    title: '追捕者的秘密',
    funTitle: '暖心破冰蛋',
    summary: '原来可怕的追捕者只是怕孤单的蛋小黑。以后游乐园永不打烊，七只一起玩！',
    hint: '线索：发现追捕者面具下的泪光或褪色合影，用温柔拥抱化解孤单。',
    accentColor: '#FF70A6',
    secondaryColor: '#A78BFA',
    backdrop: 'ending_warm',
    sfx: 'victory',
    burstStyle: 'hearts',
    actors: [
      { id: 'pink', x: 162, y: 514, scale: 1.08, expression: 'starry', prop: 'candy', facing: 1, bounceSpeed: 3.4 },
      { id: 'hunter_unmasked', x: 462, y: 508, scale: 1.18, expression: 'starry', facing: -1, bounceSpeed: 3.2 },
      { id: 'yellow', x: 312, y: 538, scale: 1.38, expression: 'starry', facing: 1, bounceSpeed: 3.8 },
    ],
  },
  eternal_park: {
    id: 'eternal_park',
    order: 4,
    category: '【全员黑化】',
    title: '永恒游乐园',
    funTitle: '午夜新主宰',
    summary: '指针停在 00:00！既然黑夜这么好玩，那六小只就一起当惊魂夜最酷的压轴 Boss 吧！',
    hint: '线索：踏入午夜钟楼终章，顺从内心的好奇戴上暗影面具。',
    accentColor: '#A855F7',
    secondaryColor: '#EC4899',
    backdrop: 'ending_dark',
    sfx: 'scream',
    burstStyle: 'shadow',
    actors: [
      { id: 'hunter', x: 464, y: 484, scale: 1.12, expression: 'corrupted', prop: 'lantern', facing: -1, bounceSpeed: 2.4, glowColor: '#C084FC' },
      { id: 'yellow', x: 266, y: 532, scale: 1.42, expression: 'corrupted', facing: 1, bounceSpeed: 3.0, glowColor: '#A855F7' },
    ],
  },
  golden_egg: {
    id: 'golden_egg',
    order: 5,
    category: '【隐藏彩蛋】',
    title: '金蛋降临',
    funTitle: '欧皇天选蛋',
    summary: '万中无一的奇迹降临！璀璨金蛋降福游乐园，今晚所有盲盒全员十连必出至臻！',
    hint: '线索：在碎镜迷宫触碰金纹，或用咸鱼轰开喷泉下的黄金密室！',
    accentColor: '#FACC15',
    secondaryColor: '#F97316',
    backdrop: 'ending_gold',
    sfx: 'victory',
    burstStyle: 'gold',
    actors: [
      { id: 'blue', x: 158, y: 520, scale: 1.02, expression: 'starry', facing: 1, bounceSpeed: 4.2 },
      { id: 'yellow', x: 478, y: 520, scale: 1.12, expression: 'starry', facing: -1, bounceSpeed: 4.5 },
      { id: 'golden', x: 318, y: 516, scale: 1.48, expression: 'starry', prop: 'crown', facing: 1, bounceSpeed: 3.4, glowColor: '#FDE047' },
    ],
  },
};

export const ENDING_LIST: EndingConfig[] = Object.values(ENDINGS).sort((a, b) => a.order - b.order);

export interface ChoiceResolution {
  option: ChoiceOption;
  timedOut: boolean;
  feedbackText: string;
  nextNodeId: string | null;
  endingId: EndingId | null;
}

/** 纯函数：解析玩家单击或超时后的剧情推进结果 */
export function resolveNodeChoice(
  nodeId: string,
  choiceIndex: 0 | 1 | null,
): ChoiceResolution {
  const node = STORY_NODES[nodeId];
  if (!node) {
    throw new Error(`Unknown story node: ${nodeId}`);
  }
  const timedOut = choiceIndex === null;
  const resolvedIndex = timedOut ? node.defaultChoiceIndex : choiceIndex;
  const option = node.choices[resolvedIndex];
  return {
    option,
    timedOut,
    feedbackText: timedOut ? node.timeoutFeedbackText : option.feedbackText,
    nextNodeId: option.nextNodeId ?? null,
    endingId: option.endingId ?? null,
  };
}

/** 纯函数：遍历整张剧情图，统计可达结局与最短/最长步数（供单元测试校验） */
export function analyzeStoryGraph(): {
  reachableEndings: EndingId[];
  minStepsToEnding: number;
  maxStepsToEnding: number;
  danglingReferences: string[];
} {
  const visitedPaths: Array<{ ending: EndingId; steps: number }> = [];
  const dangling: string[] = [];

  const dfs = (nodeId: string, steps: number, trail: Set<string>): void => {
    const node = STORY_NODES[nodeId];
    if (!node) {
      dangling.push(nodeId);
      return;
    }
    if (trail.has(nodeId)) return;
    const nextTrail = new Set(trail);
    nextTrail.add(nodeId);

    for (const choice of node.choices) {
      if (choice.endingId) {
        if (!ENDINGS[choice.endingId]) {
          dangling.push(`ending:${choice.endingId}`);
        } else {
          visitedPaths.push({ ending: choice.endingId, steps });
        }
      } else if (choice.nextNodeId) {
        dfs(choice.nextNodeId, steps + 1, nextTrail);
      } else {
        dangling.push(`${nodeId}:${choice.id}:no_target`);
      }
    }
  };

  dfs(FEED_START_NODE_ID, 1, new Set());

  const reachableEndings = Array.from(new Set(visitedPaths.map((p) => p.ending)));
  const stepCounts = visitedPaths.map((p) => p.steps);
  return {
    reachableEndings,
    minStepsToEnding: stepCounts.length ? Math.min(...stepCounts) : 0,
    maxStepsToEnding: stepCounts.length ? Math.max(...stepCounts) : 0,
    danglingReferences: dangling,
  };
}
