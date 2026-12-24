/**
 * 音频接口适配层（零 Web Audio API 实时合成）
 * 后续拉回本地后，只需在 SFX_ASSET_MAP 中填入离线 MP3 路径，并在 play() 中挂接 HTMLAudioElement 或小游戏音频 API 即可。
 */

export type SfxName =
  | 'heartbeat'
  | 'click'
  | 'scream'
  | 'victory'
  | 'whoosh'
  | 'impact'
  | 'mystery'
  | 'timeout';

export interface AudioAdapter {
  isMuted(): boolean;
  setMuted(muted: boolean): void;
  toggleMute(): boolean;
  play(sfxName: SfxName): void;
  stopAll(): void;
  getLastPlayed(): SfxName | null;
}

/** 离线音频映射预留表（本地开发时可替换为真实离线 mp3 资源路径） */
export const SFX_ASSET_MAP: Record<SfxName, string> = {
  heartbeat: '',
  click: '',
  scream: '',
  victory: '',
  whoosh: '',
  impact: '',
  mystery: '',
  timeout: '',
};

export function createAudioAdapter(initialMuted = false): AudioAdapter {
  let muted = initialMuted;
  let lastPlayed: SfxName | null = null;

  return {
    isMuted(): boolean {
      return muted;
    },
    setMuted(nextMuted: boolean): void {
      muted = Boolean(nextMuted);
    },
    toggleMute(): boolean {
      muted = !muted;
      return muted;
    },
    play(sfxName: SfxName): void {
      if (muted) return;
      lastPlayed = sfxName;
      // 预留接口：本地接入离线音频文件时可在此按 SFX_ASSET_MAP[sfxName] 触发播放
      // 例如：const src = SFX_ASSET_MAP[sfxName]; if (src) { ... }
    },
    stopAll(): void {
      // 预留接口：停止所有正在播放的循环音效（如心跳声）
    },
    getLastPlayed(): SfxName | null {
      return lastPlayed;
    },
  };
}

export const audioAdapter = createAudioAdapter(false);
