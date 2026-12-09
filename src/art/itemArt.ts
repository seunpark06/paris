import Phaser from 'phaser';
import { Px, P } from './Px';

const INK = '#2a1d23';

/** 수집 아이템 아이콘(16x16)과 HUD 아이콘 */
export function buildItemTextures(scene: Phaser.Scene) {
  const icon = (key: string, fn: (p: Px) => void, outline = true) => {
    const p = new Px(16, 16);
    fn(p);
    if (outline) p.outline(INK);
    p.toTexture(scene, 'icon-' + key);
  };
  icon('ticket', (p) => {
    p.r(1, 4, 14, 8, '#f3e6cc'); p.r(1, 4, 14, 1, '#fff8ec'); p.r(11, 4, 1, 8, '#c9b48c');
    p.r(2, 6, 6, 1, P.navy); p.r(2, 8, 4, 1, P.rose); p.r(12, 6, 2, 4, P.rose);
    p.p(1, 7, 'rgba(0,0,0,0)'); p.p(14, 8, '#d4bd96');
  });
  icon('eiffel', (p) => {
    p.r(7, 1, 2, 2, P.goldDeep); p.r(7, 3, 2, 3, P.gold); p.r(6, 6, 4, 3, P.gold); p.r(5, 9, 6, 2, P.gold);
    p.r(4, 11, 3, 3, P.gold); p.r(9, 11, 3, 3, P.gold); p.r(4, 9, 8, 1, P.goldDeep); p.r(3, 14, 10, 1, P.goldDeep);
    p.p(7, 4, '#fff8ec'); p.p(6, 7, '#fff8ec');
  });
  icon('postcard', (p) => {
    p.r(1, 3, 14, 10, '#fff8ec'); p.r(2, 4, 8, 8, '#f2b279'); p.r(2, 8, 8, 4, '#3a4d73');
    p.r(3, 9, 2, 3, '#22304f'); p.r(6, 7, 1, 5, '#22304f'); p.r(8, 10, 2, 2, '#22304f');
    p.r(11, 4, 3, 3, P.rose); p.r(11, 9, 3, 1, '#c9b48c'); p.r(11, 11, 3, 1, '#c9b48c');
  });
  icon('melody', (p) => {
    p.r(3, 10, 4, 3, P.gold); p.r(10, 9, 4, 3, P.gold); p.r(6, 2, 1, 9, P.gold); p.r(13, 1, 1, 9, P.gold);
    p.r(6, 1, 8, 2, P.goldDeep); p.p(4, 10, '#fff8ec');
  });
  icon('candle', (p) => {
    p.r(6, 7, 4, 7, '#f3e6cc'); p.r(6, 7, 1, 7, '#fff8ec'); p.r(5, 14, 6, 1, '#c9b48c');
    p.r(7, 2, 2, 4, P.orange); p.p(7, 1, P.gold); p.r(7, 4, 2, 2, '#fff2c0'); p.p(8, 6, INK);
  });
  icon('croissant', (p) => {
    p.r(2, 8, 3, 3, '#c98a3e'); p.r(4, 6, 8, 6, '#e0a450'); p.r(11, 8, 3, 3, '#c98a3e');
    p.r(5, 6, 6, 1, '#f2c27a'); p.vline(6, 6, 11, '#b0702e'); p.vline(9, 6, 11, '#b0702e'); p.r(4, 11, 8, 1, '#a86424');
  });
  icon('metro', (p) => {
    p.r(2, 4, 12, 8, '#f0ead8'); p.r(2, 4, 12, 2, '#5c8068'); p.r(3, 8, 6, 1, '#7a8fb0'); p.r(3, 10, 4, 1, '#7a8fb0');
    p.r(11, 7, 2, 4, '#2a2a2e');
  });
  icon('receipt', (p) => {
    p.r(4, 1, 8, 14, '#fbf6ea'); for (let x = 4; x < 12; x += 2) p.p(x, 15, 'rgba(0,0,0,0)');
    for (let y = 3; y < 12; y += 2) p.r(5, y, y % 4 === 1 ? 6 : 4, 1, '#a89a88');
    p.r(9, 12, 2, 1, P.rose);
  });
  icon('photo', (p) => {
    p.r(2, 2, 12, 13, '#fff8ec'); p.r(3, 3, 10, 8, '#f2b279'); p.r(3, 8, 10, 3, '#6f8f5a');
    p.r(7, 4, 2, 6, '#5e4033'); p.r(6, 9, 4, 1, '#5e4033'); p.r(4, 12, 6, 1, '#d4bd96');
  });
  icon('letter', (p) => {
    p.r(1, 4, 14, 9, '#f3e6cc'); p.line(1, 4, 8, 9, '#c9b48c'); p.line(14, 4, 8, 9, '#c9b48c');
    p.r(7, 8, 3, 3, P.red); p.p(8, 9, '#e8955a');
  });
  icon('passport', (p) => {
    p.r(3, 1, 10, 14, '#7a2f34'); p.r(3, 1, 1, 14, '#5a2026'); p.disc(8, 7, 2, P.gold); p.r(5, 11, 6, 1, P.gold);
  });

  // HUD 아이콘 (16x16)
  icon('hud-map', (p) => {
    p.r(1, 3, 4, 11, '#e8d6b4'); p.r(5, 2, 5, 11, '#f3e6cc'); p.r(10, 3, 5, 11, '#e8d6b4');
    p.line(2, 10, 7, 6, P.rose); p.line(7, 6, 13, 9, P.rose); p.r(12, 5, 2, 2, P.red);
  });
  icon('hud-diary', (p) => {
    p.r(2, 2, 12, 12, '#7a5238'); p.r(2, 2, 12, 1, '#a8764e'); p.r(12, 2, 2, 12, '#4f3427');
    p.r(4, 4, 6, 4, '#f3e6cc'); p.r(5, 5, 4, 2, P.rose); p.r(2, 7, 12, 1, P.gold); p.r(7, 7, 2, 3, P.gold);
  });
  icon('hud-album', (p) => {
    p.r(1, 2, 14, 12, '#d9798b'); p.r(1, 2, 14, 1, '#eda7b1'); p.r(7, 2, 2, 12, '#a8566a');
    p.r(3, 4, 3, 4, '#fff8ec'); p.r(10, 5, 3, 4, '#fff8ec'); p.r(3, 10, 3, 2, '#f4d48a');
  });
  icon('hud-camera', (p) => {
    p.r(1, 5, 14, 9, '#3a3434'); p.r(4, 3, 4, 2, '#3a3434'); p.disc(8, 9, 3, '#59606e'); p.r(7, 8, 2, 2, '#a9c0d8');
    p.r(12, 6, 2, 1, '#f4d48a'); p.r(1, 6, 14, 1, '#59606e');
  });
  icon('hud-settings', (p) => {
    p.disc(8, 8, 5, '#a08a6a'); p.disc(8, 8, 2, '#2a1d23');
    for (const [x, y] of [[7, 1], [7, 13], [1, 7], [13, 7]]) p.r(x, y, 2, 2, '#a08a6a');
    p.p(6, 5, '#d4bd96');
  });
  icon('hud-free', (p) => {
    p.r(2, 3, 12, 10, '#22304f'); p.r(9, 5, 3, 3, '#f4d48a'); p.p(4, 5, '#fff8ec'); p.p(6, 9, '#fff8ec'); p.p(12, 11, '#fff8ec');
  });
  // 키 아이콘 (상호작용 안내)
  {
    const p = new Px(11, 11);
    p.r(0, 1, 11, 10, '#2a1d23'); p.r(1, 0, 9, 10, '#f3e6cc'); p.r(1, 8, 9, 2, '#c9b48c');
    p.toTexture(scene, 'keycap');
  }
  // 모바일 조이스틱
  {
    const p = new Px(48, 48);
    p.alpha(0.35, () => p.disc(24, 24, 22, '#151d33'));
    p.alpha(0.6, () => { p.disc(24, 24, 22, '#f3e6cc'); p.disc(24, 24, 20, 'rgba(0,0,0,0)'); });
    const g = p.g; g.globalCompositeOperation = 'destination-out'; p.disc(24, 24, 20, '#000'); g.globalCompositeOperation = 'source-over';
    p.alpha(0.3, () => p.disc(24, 24, 20, '#151d33'));
    p.toTexture(scene, 'joyBase');
    const k = new Px(22, 22);
    k.alpha(0.85, () => k.disc(11, 11, 9, '#f3e6cc'));
    k.disc(10, 10, 4, '#fff8ec');
    k.toTexture(scene, 'joyKnob');
    const a = new Px(40, 40);
    a.alpha(0.75, () => a.disc(20, 20, 18, '#d9798b'));
    a.alpha(0.9, () => a.disc(19, 18, 14, '#eda7b1'));
    a.toTexture(scene, 'actionBtn');
  }
}
