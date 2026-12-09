import type { CharId } from '../data/characters';
import { MEDIA } from '../data/media';

/**
 * 저장 시스템 — 모든 진행 상황은 브라우저 LocalStorage 에만 저장됩니다.
 * 외부 서버로 아무것도 전송하지 않습니다. (소원 내용 포함)
 */
const KEY = 'our-paris-forever/v1';

export interface GamePhoto {
  id: string;
  location: string;
  data: string; // 작은 JPEG data URL
  time: number;
}

export interface SaveData {
  version: 1;
  started: boolean;
  step: number; // STORY 인덱스
  player: CharId;
  items: string[];
  visited: string[];
  photos: GamePhoto[];
  photoCount: Record<string, number>; // 장소별 셔터 횟수 (앨범 해금용)
  candles: number;
  wishes: { text: string; time: number }[];
  endingSeen: boolean;
  flags: Record<string, boolean>;
  settings: { music: number; sfx: number; grain: boolean; textSpeed: number };
}

const fresh = (): SaveData => ({
  version: 1,
  started: false,
  step: 0,
  player: 'seeun',
  items: [],
  visited: [],
  photos: [],
  photoCount: {},
  candles: 0,
  wishes: [],
  endingSeen: false,
  flags: {},
  settings: { music: 0.8, sfx: 0.8, grain: true, textSpeed: 1 },
});

class SaveStore {
  data: SaveData = fresh();
  private listeners: (() => void)[] = [];

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const base = fresh();
        this.data = { ...base, ...parsed, settings: { ...base.settings, ...(parsed.settings ?? {}) } };
      }
    } catch {
      this.data = fresh();
    }
    return this.data;
  }

  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // 용량 초과: 오래된 게임 속 사진부터 줄여서 다시 시도
      while (this.data.photos.length > 0) {
        this.data.photos.shift();
        try {
          localStorage.setItem(KEY, JSON.stringify(this.data));
          break;
        } catch { /* 계속 줄이기 */ }
      }
    }
    this.listeners.forEach((l) => l());
  }

  onChange(fn: () => void) { this.listeners.push(fn); }

  get d() { return this.data; }

  hasProgress() { return this.data.started; }

  newJourney(player: CharId, keepMemories: boolean) {
    const keep = keepMemories ? this.data : null;
    const settings = this.data.settings;
    this.data = fresh();
    this.data.settings = settings;
    if (keep) {
      this.data.items = keep.items;
      this.data.visited = keep.visited;
      this.data.photos = keep.photos;
      this.data.photoCount = keep.photoCount;
      this.data.candles = keep.candles;
      this.data.wishes = keep.wishes;
      this.data.endingSeen = keep.endingSeen;
      this.data.flags = Object.fromEntries(Object.entries(keep.flags).filter(([k]) => k.startsWith('secret-') || k === 'busking-listened' || k === 'metro-ridden'));
    }
    this.data.player = player;
    this.data.started = true;
    this.save();
  }

  resetAll() {
    const settings = this.data.settings;
    this.data = fresh();
    this.data.settings = settings;
    this.save();
  }

  hasItem(id: string) { return this.data.items.includes(id); }
  addItem(id: string) {
    if (this.hasItem(id)) return false;
    this.data.items.push(id);
    this.save();
    return true;
  }
  visit(loc: string) {
    if (!this.data.visited.includes(loc)) { this.data.visited.push(loc); this.save(); return true; }
    return false;
  }
  flag(name: string) { return !!this.data.flags[name]; }
  setFlag(name: string, v = true) { this.data.flags[name] = v; this.save(); }

  addPhoto(location: string, data: string) {
    this.data.photos.push({ id: 'p' + Date.now(), location, data, time: Date.now() });
    if (this.data.photos.length > 24) this.data.photos.shift();
    this.data.photoCount[location] = (this.data.photoCount[location] ?? 0) + 1;
    this.save();
  }

  /** 앨범 항목이 해금되었는지 */
  isUnlocked(id: string) {
    const m = MEDIA.find((e) => e.id === id);
    if (!m) return false;
    const [kind, arg] = m.unlock.split(':');
    if (kind === 'always') return true;
    if (kind === 'visit') return this.data.visited.includes(arg);
    if (kind === 'flag') return this.flag(arg);
    if (kind === 'photo') {
      const sameLoc = MEDIA.filter((e) => e.unlock === m.unlock);
      const idx = sameLoc.indexOf(m);
      return (this.data.photoCount[arg] ?? 0) > idx;
    }
    return false;
  }
}

export const Save = new SaveStore();
