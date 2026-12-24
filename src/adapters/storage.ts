/**
 * 存档接口适配层
 * 默认基于 localStorage 持久化已解锁结局与游玩统计，并兼容无 localStorage 环境（如 SSR/隐私模式/单元测试）。
 */

export const STORAGE_KEY = 'eggy_fright_night_save_v1';

export interface SaveData {
  unlockedEndings: string[];
  playCount: number;
  lastEndingId: string | null;
  muted: boolean;
}

export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageAdapter {
  load(): SaveData;
  unlockEnding(endingId: string): SaveData;
  setMuted(muted: boolean): SaveData;
  getUnlockedEndings(): string[];
  hasEnding(endingId: string): boolean;
  reset(): SaveData;
}

const DEFAULT_SAVE: SaveData = {
  unlockedEndings: [],
  playCount: 0,
  lastEndingId: null,
  muted: false,
};

function createMemoryBackend(): StorageBackend {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function resolveDefaultBackend(): StorageBackend {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const testKey = '__eggy_storage_probe__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return window.localStorage;
    }
  } catch {
    // 隐私模式或受限环境自动降级为内存存储
  }
  return createMemoryBackend();
}

function sanitizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, unlockedEndings: [] };
  }
  const obj = raw as Partial<SaveData>;
  const uniqueEndings = Array.isArray(obj.unlockedEndings)
    ? Array.from(
        new Set(
          obj.unlockedEndings.filter((id): id is string => typeof id === 'string' && id.length > 0),
        ),
      )
    : [];

  return {
    unlockedEndings: uniqueEndings,
    playCount: typeof obj.playCount === 'number' && Number.isFinite(obj.playCount) ? obj.playCount : 0,
    lastEndingId: typeof obj.lastEndingId === 'string' ? obj.lastEndingId : null,
    muted: Boolean(obj.muted),
  };
}

export function createStorageAdapter(backend?: StorageBackend): StorageAdapter {
  const store = backend ?? resolveDefaultBackend();

  const save = (data: SaveData): SaveData => {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // 忽略配额限制异常，保证游戏流程不中断
    }
    return data;
  };

  const load = (): SaveData => {
    try {
      const text = store.getItem(STORAGE_KEY);
      if (!text) return { ...DEFAULT_SAVE, unlockedEndings: [] };
      return sanitizeSave(JSON.parse(text));
    } catch {
      return { ...DEFAULT_SAVE, unlockedEndings: [] };
    }
  };

  return {
    load,
    unlockEnding(endingId: string): SaveData {
      const current = load();
      const nextUnlocked = current.unlockedEndings.includes(endingId)
        ? current.unlockedEndings
        : [...current.unlockedEndings, endingId];
      return save({
        ...current,
        unlockedEndings: nextUnlocked,
        playCount: current.playCount + 1,
        lastEndingId: endingId,
      });
    },
    setMuted(muted: boolean): SaveData {
      const current = load();
      return save({
        ...current,
        muted: Boolean(muted),
      });
    },
    getUnlockedEndings(): string[] {
      return load().unlockedEndings;
    },
    hasEnding(endingId: string): boolean {
      return load().unlockedEndings.includes(endingId);
    },
    reset(): SaveData {
      try {
        store.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      return { ...DEFAULT_SAVE, unlockedEndings: [] };
    },
  };
}

export const storageAdapter = createStorageAdapter();
