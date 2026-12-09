import Phaser from 'phaser';
import { GAME_W, GAME_H, FONT, FONT_BOLD } from '../core/constants';
import { Px } from '../art/Px';
import { rng } from '../core/util';
import { Audio2 } from '../systems/AudioSystem';
import { UIScene } from '../scenes/UIScene';

export const INK = '#2a1d23';
export const INK_N = 0x2a1d23;
export const RED_N = 0xb84a46;

export interface OverlayData { fromGame?: boolean; free?: boolean; standalone?: boolean }

/** 오래된 종이 텍스처 (얼룩, 바랜 가장자리) */
export function paperTexture(scene: Phaser.Scene, key: string, w: number, h: number, seed = 1, base = '#f3e6cc') {
  if (scene.textures.exists(key)) return key;
  const p = new Px(w, h);
  const r = rng(seed);
  p.r(0, 0, w, h, base);
  p.dither(0, 0, w, h, '#eadbbd', 0.18, seed);
  p.dither(0, 0, w, h, '#f8efdc', 0.08, seed + 3);
  // 바랜 가장자리
  for (let i = 0; i < 6; i++) {
    const c = ['#d9c39c', '#e0cca8', '#e6d4b2', '#eadabb', '#eee0c4', '#f0e3c8'][i];
    p.r(i, i, w - i * 2, 1, c); p.r(i, h - 1 - i, w - i * 2, 1, c);
    p.r(i, i, 1, h - i * 2, c); p.r(w - 1 - i, i, 1, h - i * 2, c);
  }
  // 커피 얼룩 고리
  for (let k = 0; k < 2; k++) {
    const cx = 30 + r() * (w - 60), cy = 30 + r() * (h - 60), rad = 10 + r() * 14;
    for (let a = 0; a < Math.PI * 2; a += 0.02) {
      if (r() > 0.7) continue;
      p.p(Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad), '#dcc39a');
    }
  }
  // 모서리 접힘
  for (let i = 0; i < 10; i++) { p.r(w - 10 + i, h - 10 + (9 - i), 10 - i, 1 + 0, '#d6c098'); }
  p.r(0, 0, w, 1, '#8a7258'); p.r(0, h - 1, w, 1, '#8a7258'); p.r(0, 0, 1, h, '#8a7258'); p.r(w - 1, 0, 1, h, '#8a7258');
  p.toTexture(scene, key);
  return key;
}

/** 마스킹 테이프 */
export function tapeTexture(scene: Phaser.Scene) {
  const make = (key: string, col: string, stripe: string) => {
    if (scene.textures.exists(key)) return;
    const p = new Px(36, 11);
    p.r(0, 0, 36, 11, col);
    for (let x = 2; x < 36; x += 6) p.r(x, 0, 2, 11, stripe);
    for (let y = 0; y < 11; y += 2) { p.p(0, y, stripe); p.p(35, y + 1, stripe); }
    p.toTexture(scene, key);
  };
  make('tapeRose', '#e8a0aa', '#f0b6be');
  make('tapeYellow', '#ead08a', '#f2dda4');
  make('tapeBlue', '#a8bcd8', '#bccbe2');
}

/** 고무 스탬프 */
export function stamp(scene: Phaser.Scene, x: number, y: number, text: string, color = RED_N, size = 26, angle = -12) {
  const c = scene.add.container(x, y).setAngle(angle);
  const g = scene.add.graphics();
  g.lineStyle(2, color, 0.85).strokeCircle(0, 0, size);
  g.lineStyle(1, color, 0.85).strokeCircle(0, 0, size - 4);
  const t = scene.add.text(0, 0, text, { fontFamily: FONT_BOLD, fontSize: `${Math.max(8, Math.round(size / 2.6))}px`, color: Phaser.Display.Color.IntegerToColor(color).rgba }).setOrigin(0.5).setAlpha(0.85);
  c.add([g, t]);
  return c;
}

/** 공통 오버레이: 어두운 배경, 닫기, 등장 애니메이션 */
export abstract class OverlayBase extends Phaser.Scene {
  data0: OverlayData = {};
  root!: Phaser.GameObjects.Container;
  protected closing = false;
  protected toggleKey = '';

  init(d: OverlayData) { this.data0 = d ?? {}; this.closing = false; }

  abstract build(): void;

  create() {
    tapeTexture(this);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0b0a10, this.data0.standalone ? 1 : 0.7).setOrigin(0).setInteractive();
    this.root = this.add.container(0, 8).setAlpha(0);
    this.build();
    this.tweens.add({ targets: this.root, alpha: 1, y: 0, duration: 380, ease: 'Sine.out' });
    if (this.data0.standalone) { UIScene.I.setHud(false); UIScene.I.fadeIn(900); }
    Audio2.sfx('page', { vol: 0.6 });
    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => this.close());
    if (this.toggleKey) kb.on('keydown-' + this.toggleKey, () => this.close());
    const x = this.add.text(GAME_W - 18, 16, this.data0.standalone ? '타이틀로 ✕' : '닫기 ✕', { fontFamily: FONT, fontSize: '11px', color: '#f3e6cc', backgroundColor: '#2a1d23', padding: { x: 6, y: 3 } })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    x.on('pointerdown', () => this.close());
  }

  close() {
    if (this.closing) return;
    this.closing = true;
    Audio2.sfx('page', { vol: 0.5 });
    if (this.data0.standalone) {
      UIScene.I.fadeOut(900).then(() => this.scene.start('Title', { fromEnding: true }));
      return;
    }
    this.tweens.add({ targets: this.root, alpha: 0, y: 6, duration: 220, onComplete: () => this.scene.stop() });
  }

  /** 간단한 버튼 (종이 위 잉크 글씨) */
  button(x: number, y: number, label: string, fn: () => void, opt: { size?: number; color?: string; bg?: string } = {}) {
    const t = this.add.text(x, y, label, {
      fontFamily: FONT, fontSize: `${opt.size ?? 12}px`, color: opt.color ?? INK,
      backgroundColor: opt.bg ?? '#f9eed6', padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    t.on('pointerover', () => t.setStyle({ backgroundColor: '#f4d48a' }));
    t.on('pointerout', () => t.setStyle({ backgroundColor: opt.bg ?? '#f9eed6' }));
    t.on('pointerdown', () => { Audio2.sfx('ui', { vol: 0.6 }); fn(); });
    this.root.add(t);
    return t;
  }
}
