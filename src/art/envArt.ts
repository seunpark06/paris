import Phaser from 'phaser';
import { Px, P } from './Px';
import { rng, shade } from '../core/util';
import { tinyText } from './tinyFont';

const INK = '#2a1d23';

/** 부드러운 원형 빛 (ADD 블렌드용) */
function glow(scene: Phaser.Scene, key: string, size: number, power = 1) {
  const p = new Px(size, size);
  const g = p.g;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, `rgba(255,255,255,${0.9 * power})`);
  grd.addColorStop(0.25, `rgba(255,255,255,${0.45 * power})`);
  grd.addColorStop(0.6, `rgba(255,255,255,${0.12 * power})`);
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  p.toTexture(scene, key);
}

export function buildEnvTextures(scene: Phaser.Scene) {
  glow(scene, 'glow', 64);
  glow(scene, 'glowSoft', 128, 0.7);

  // 그림자
  {
    const p = new Px(16, 6);
    p.alpha(0.32, () => p.ellipse(8, 3, 7, 2, '#1a1018'));
    p.toTexture(scene, 'shadow');
  }
  // 필름 그레인
  {
    const p = new Px(128, 128);
    const r = rng(7);
    for (let i = 0; i < 2600; i++) {
      const v = r();
      p.alpha(0.05 + r() * 0.08, () => p.p(Math.floor(r() * 128), Math.floor(r() * 128), v > 0.5 ? '#fff4e0' : '#1a1210'));
    }
    p.toTexture(scene, 'grain');
  }
  // 비네팅
  {
    const p = new Px(320, 180);
    const g = p.g;
    const grd = g.createRadialGradient(160, 90, 60, 160, 90, 200);
    grd.addColorStop(0, 'rgba(20,12,16,0)');
    grd.addColorStop(0.7, 'rgba(20,12,16,0.18)');
    grd.addColorStop(1, 'rgba(20,12,16,0.55)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 320, 180);
    p.toTexture(scene, 'vignette');
  }
  // 별 (3프레임 반짝임)
  {
    const p = new Px(15, 5);
    p.p(2, 2, '#fff8ec');
    p.p(7, 2, '#fff8ec'); p.p(6, 2, '#c9d4ff'); p.p(8, 2, '#c9d4ff'); p.p(7, 1, '#c9d4ff'); p.p(7, 3, '#c9d4ff');
    p.p(12, 2, '#ffffff'); p.hline(10, 14, 2, '#c9d4ff'); p.vline(12, 0, 4, '#c9d4ff'); p.p(12, 2, '#ffffff');
    p.toTexture(scene, 'star', 5, 5);
  }
  // 구름 3종
  const cloud = (key: string, w: number, h: number, seed: number) => {
    const p = new Px(w, h);
    const r = rng(seed);
    const puffs: [number, number, number][] = [];
    const n = Math.floor(w / 9);
    for (let i = 0; i < n; i++) {
      const cx = 6 + (i / (n - 1 || 1)) * (w - 12);
      const rad = 3 + Math.floor(r() * (h / 2 - 3)) + (i > 0 && i < n - 1 ? 2 : 0);
      puffs.push([cx, h - rad - 1, rad]);
    }
    puffs.forEach(([x, y, rr]) => p.disc(x, y, rr, '#c9b2c4'));
    puffs.forEach(([x, y, rr]) => p.disc(x - 1, y - 1, rr - 1, '#f6e7dc'));
    puffs.forEach(([x, y, rr]) => p.disc(x - 2, y - 2, Math.max(1, rr - 3), '#fff8ec'));
    p.r(2, h - 2, w - 4, 1, '#b39aae');
    p.toTexture(scene, key);
  };
  cloud('cloud0', 64, 20, 3);
  cloud('cloud1', 44, 16, 9);
  cloud('cloud2', 90, 24, 21);
  // 새 (2프레임)
  {
    const p = new Px(14, 5);
    p.p(0, 1, INK); p.p(1, 2, INK); p.p(2, 2, INK); p.p(3, 3, INK); p.p(4, 2, INK); p.p(5, 2, INK); p.p(6, 1, INK);
    p.p(7, 3, INK); p.p(8, 3, INK); p.p(9, 3, INK); p.p(10, 3, INK); p.p(11, 3, INK); p.p(12, 3, INK); p.p(13, 3, INK); p.p(10, 2, INK);
    p.toTexture(scene, 'bird', 7, 5);
  }
  // 낙엽
  {
    const p = new Px(12, 4);
    const cols = ['#d98a46', '#c0603a', '#e8b25a'];
    cols.forEach((c, i) => { p.r(i * 4, 1, 3, 2, c); p.p(i * 4 + (i % 2 ? 0 : 2), 0, c); p.p(i * 4 + 1, 3, shade(c, -0.3)); });
    p.toTexture(scene, 'leaf', 4, 4);
  }
  // 빗방울 & 물 튐
  { const p = new Px(1, 6); p.alpha(0.75, () => p.r(0, 0, 1, 6, '#b8c8e8')); p.toTexture(scene, 'rain'); }
  { const p = new Px(6, 3); p.p(0, 1, '#c8d6f0'); p.p(5, 1, '#c8d6f0'); p.p(2, 0, '#c8d6f0'); p.p(3, 0, '#c8d6f0'); p.toTexture(scene, 'splash'); }
  // 음표
  {
    const p = new Px(16, 8);
    p.r(1, 5, 3, 2, P.gold); p.r(3, 0, 1, 6, P.gold); p.r(4, 1, 2, 1, P.gold); p.p(5, 2, P.gold);
    p.r(8, 5, 3, 2, P.gold); p.r(13, 4, 3, 2, P.gold); p.r(10, 0, 1, 6, P.gold); p.r(15, 0, 1, 5, P.gold); p.r(10, 0, 6, 1, P.gold); p.r(10, 1, 6, 1, P.goldDeep);
    p.toTexture(scene, 'note', 8, 8);
  }
  // 반짝이 (4프레임)
  {
    const p = new Px(36, 9);
    const W = '#fff8ec', Y = '#f4d48a';
    p.p(4, 4, W);
    p.p(13, 4, W); p.p(12, 4, Y); p.p(14, 4, Y); p.p(13, 3, Y); p.p(13, 5, Y);
    p.hline(19, 25, 4, Y); p.vline(22, 1, 7, Y); p.p(22, 4, W); p.p(21, 4, W); p.p(23, 4, W); p.p(22, 3, W); p.p(22, 5, W);
    p.hline(27, 35, 4, Y); p.vline(31, 0, 8, Y); p.r(30, 3, 3, 3, W); p.p(29, 2, Y); p.p(33, 2, Y); p.p(29, 6, Y); p.p(33, 6, Y);
    p.toTexture(scene, 'sparkle', 9, 9);
  }
  { const p = new Px(2, 2); p.r(0, 0, 2, 2, '#fff4d8'); p.toTexture(scene, 'dust'); }
  { const p = new Px(1, 1); p.p(0, 0, '#ffffff'); p.toTexture(scene, 'px'); }
  { const p = new Px(4, 4); p.r(1, 0, 2, 4, '#ffffff'); p.r(0, 1, 4, 2, '#ffffff'); p.toTexture(scene, 'dot'); }

  // ───────────── 바닥 타일 ─────────────
  {
    const p = new Px(32, 16);
    p.r(0, 0, 32, 16, '#6e6058');
    const r = rng(11);
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 2 : 0;
      for (let i = -1; i < 6; i++) {
        const x = i * 6 + off, y = row * 4;
        const base = ['#a7978a', '#9b8b80', '#b2a294', '#988678'][Math.floor(r() * 4)];
        p.r(x + 1, y + 1, 4, 2, base);
        p.r(x + 2, y, 2, 1, base);
        p.p(x + 1, y + 1, shade(base, 0.2)); p.p(x + 2, y, shade(base, 0.25));
        p.r(x + 2, y + 3, 3, 1, shade(base, -0.25));
      }
    }
    p.toTexture(scene, 'cobble');
  }
  {
    const p = new Px(32, 8);
    p.r(0, 0, 32, 8, '#c9b79a');
    p.dither(0, 0, 32, 8, '#bca98b', 0.3);
    p.hline(0, 31, 7, '#a8957a'); p.vline(15, 0, 7, '#a8957a'); p.vline(31, 0, 7, '#a8957a');
    p.hline(0, 31, 0, '#d9c9ad');
    p.toTexture(scene, 'sidewalk');
  }
  {
    const p = new Px(32, 16);
    p.r(0, 0, 32, 16, '#6f8f5a');
    p.dither(0, 0, 32, 16, '#7c9c62', 0.35, 1);
    const r = rng(5);
    for (let i = 0; i < 18; i++) { const x = Math.floor(r() * 31), y = Math.floor(r() * 15); p.p(x, y, '#9bb57a'); p.p(x, y + 1, '#4a6640'); }
    p.toTexture(scene, 'grass');
  }
  {
    const p = new Px(32, 16);
    p.r(0, 0, 32, 16, '#d8c49a');
    p.dither(0, 0, 32, 16, '#cbb58a', 0.25, 2);
    const r = rng(8);
    for (let i = 0; i < 20; i++) p.p(Math.floor(r() * 32), Math.floor(r() * 16), r() > 0.5 ? '#e9d9b6' : '#b29d74');
    p.toTexture(scene, 'gravel');
  }

  // ───────────── 소품 ─────────────
  // 파리 가로등
  {
    const p = new Px(13, 46);
    const I = P.iron, IL = P.ironLight;
    p.r(6, 0, 1, 2, I);
    p.r(4, 2, 5, 1, I); p.r(3, 3, 7, 1, I);
    p.r(3, 4, 7, 7, '#e9dcb8'); p.r(4, 4, 1, 7, '#fff4d6');
    p.vline(3, 4, 10, I); p.vline(9, 4, 10, I); p.vline(6, 4, 10, IL);
    p.r(3, 11, 7, 1, I); p.r(4, 12, 5, 1, I); p.r(5, 13, 3, 2, I);
    p.r(5, 15, 3, 1, IL);
    p.r(6, 16, 1, 22, I); p.r(5, 16, 1, 22, IL);
    p.r(4, 22, 5, 1, I); p.r(4, 30, 5, 1, I);
    p.r(4, 37, 5, 2, I); p.r(3, 39, 7, 4, I); p.r(2, 43, 9, 2, I); p.r(3, 39, 1, 4, IL);
    p.outline(INK);
    p.toTexture(scene, 'lamp');
  }
  // 벤치
  {
    const p = new Px(32, 18);
    const W = P.wood, WD = P.woodDark;
    p.r(3, 1, 26, 2, W); p.r(3, 4, 26, 2, W); p.r(3, 3, 26, 1, WD); p.r(3, 6, 26, 1, WD);
    p.r(3, 1, 26, 1, shade(W, 0.2));
    p.r(2, 9, 28, 2, W); p.r(2, 11, 28, 1, WD); p.r(2, 9, 28, 1, shade(W, 0.2));
    p.r(3, 1, 2, 16, P.iron); p.r(27, 1, 2, 16, P.iron);
    p.r(1, 8, 4, 1, P.iron); p.r(27, 8, 4, 1, P.iron);
    p.r(14, 12, 4, 1, P.iron);
    p.outline(INK);
    p.toTexture(scene, 'bench');
  }
  // 카페 테이블 + 라탄 의자 2개
  {
    const p = new Px(34, 22);
    const chair = (x: number, flip: boolean) => {
      const c = new Px(9, 18);
      c.r(1, 0, 2, 10, '#b98a52'); c.r(1, 0, 6, 1, '#b98a52');
      for (let y = 1; y < 9; y += 2) c.r(3, y, 4, 1, '#d9b47a');
      for (let y = 2; y < 9; y += 2) c.r(3, y, 4, 1, '#a87a44');
      c.r(1, 9, 8, 2, '#c99a5e'); c.r(1, 11, 8, 1, '#8a6034');
      c.r(1, 12, 1, 6, '#6a4626'); c.r(7, 12, 1, 6, '#6a4626');
      p.draw(c, x, 4, flip);
    };
    chair(0, false);
    chair(25, true);
    p.r(11, 7, 12, 2, '#f0ebe0'); p.r(12, 6, 10, 1, '#f8f4ea'); p.r(11, 9, 12, 1, '#c9c0b0');
    p.r(16, 10, 2, 9, P.iron); p.r(13, 19, 8, 2, P.iron);
    p.r(14, 4, 2, 2, '#fff8ec'); p.r(14, 3, 2, 1, '#6a4a3a');
    p.outline(INK);
    p.toTexture(scene, 'cafeSet');
  }
  // 플라타너스 나무 (3프레임 흔들림)
  {
    const w = 50, h = 64;
    const sheet = new Px(w * 3, h);
    for (let f = 0; f < 3; f++) {
      const p = new Px(w, h);
      const r = rng(17);
      p.r(23, 36, 5, 28, '#6e5a48'); p.r(23, 36, 2, 28, '#8a7660'); p.r(26, 44, 1, 6, '#5a4a3a');
      p.r(20, 60, 11, 4, '#6e5a48');
      p.line(25, 40, 16, 30, '#6e5a48'); p.line(26, 40, 36, 28, '#6e5a48');
      const blobs: [number, number, number][] = [];
      for (let i = 0; i < 14; i++) blobs.push([10 + r() * 30, 8 + r() * 26, 6 + r() * 6]);
      const sway = (y: number) => (f === 0 ? 0 : f === 1 ? (y < 20 ? 1 : 0) : y < 14 ? 2 : y < 26 ? 1 : 0);
      blobs.forEach(([x, y, rr]) => p.disc(x + sway(y), y, rr, '#4a6640'));
      blobs.forEach(([x, y, rr]) => p.disc(x + sway(y) - 1, y - 2, rr - 2, '#6f8f5a'));
      blobs.forEach(([x, y, rr]) => p.disc(x + sway(y) - 2, y - 3, Math.max(1, rr - 5), '#9bb57a'));
      for (let i = 0; i < 30; i++) { const x = Math.floor(8 + r() * 34), y = Math.floor(6 + r() * 30); p.p(x + sway(y), y, r() > 0.6 ? '#d9b45a' : '#c3d68e'); }
      p.outline('#2f3d2a');
      sheet.draw(p, f * w, 0);
    }
    sheet.toTexture(scene, 'tree', w, h);
  }
  // 작은 관목/화분
  {
    const p = new Px(22, 16);
    p.r(2, 9, 18, 7, P.terracotta); p.r(2, 9, 18, 1, shade(P.terracotta, 0.2)); p.r(2, 14, 18, 2, shade(P.terracotta, -0.2));
    const r = rng(41);
    for (let i = 0; i < 9; i++) p.disc(4 + i * 2, 6 + Math.floor(r() * 2), 3, '#4a6640');
    for (let i = 0; i < 12; i++) p.p(3 + Math.floor(r() * 16), 2 + Math.floor(r() * 7), r() > 0.5 ? P.red : P.roseLight);
    p.outline(INK);
    p.toTexture(scene, 'planter');
  }
  // 꽃 가게 가판대
  {
    const p = new Px(56, 40);
    for (let i = 0; i < 7; i++) p.r(2 + i * 7.5, 0, 8, 7, i % 2 ? '#f3e6cc' : '#5f7d4e');
    for (let i = 0; i < 14; i++) p.r(2 + i * 3.7, 7, 3, 1, i % 2 ? '#f3e6cc' : '#5f7d4e');
    p.r(3, 8, 1, 14, P.iron); p.r(52, 8, 1, 14, P.iron);
    p.r(2, 26, 52, 10, '#4a6640'); p.r(2, 26, 52, 1, '#6f8f5a'); p.r(2, 35, 52, 1, '#30472f');
    for (let i = 0; i < 6; i++) p.r(4 + i * 8.5, 28, 1, 7, '#30472f');
    const r = rng(23);
    const fl = ['#d9798b', '#b84a46', '#fff8ec', '#f4d48a', '#eda7b1', '#c06aa8', '#e8955a'];
    for (let b = 0; b < 6; b++) {
      const bx = 4 + b * 8.5;
      p.r(bx + 1, 22, 6, 5, '#7c6a54'); p.r(bx + 1, 22, 6, 1, '#a08a6a');
      const c = fl[Math.floor(r() * fl.length)];
      for (let k = 0; k < 9; k++) { const x = bx + 1 + Math.floor(r() * 6), y = 15 + Math.floor(r() * 7); p.p(x, y + 1, '#4a6640'); p.r(x, y, 2, 1, c); }
    }
    p.r(36, 37, 6, 3, '#3a3036'); p.r(10, 37, 6, 3, '#3a3036');
    p.outline(INK);
    p.toTexture(scene, 'flowerStall');
  }
  // 모리스 광고탑
  {
    const p = new Px(18, 44);
    p.r(7, 0, 4, 2, '#3d5a3a'); p.r(4, 2, 10, 3, '#3d5a3a'); p.r(2, 5, 14, 2, '#30472f'); p.r(4, 2, 3, 1, '#5f7d4e');
    p.r(3, 7, 12, 30, '#d9cbb0');
    const posters = ['#b84a46', '#22304f', '#e8955a', '#d9798b', '#6f8f5a', '#f4d48a'];
    for (let i = 0; i < 4; i++) {
      const c = posters[i % posters.length], c2 = posters[(i + 2) % posters.length];
      p.r(4 + (i % 2) * 6, 8 + Math.floor(i / 2) * 14, 5, 12, c);
      p.r(5 + (i % 2) * 6, 10 + Math.floor(i / 2) * 14, 3, 2, c2);
      p.r(5 + (i % 2) * 6, 14 + Math.floor(i / 2) * 14, 3, 1, '#fff8ec');
    }
    p.r(3, 7, 2, 30, 'rgba(40,30,30,0.25)'); p.r(13, 7, 2, 30, 'rgba(40,30,30,0.35)');
    p.r(2, 37, 14, 3, '#30472f'); p.r(3, 40, 12, 4, '#3d5a3a');
    p.outline(INK);
    p.toTexture(scene, 'morris');
  }
  // 메트로 입구 (아르누보)
  {
    const p = new Px(64, 52);
    const G1 = '#3e5d4a', G2 = '#5c8068';
    p.r(6, 34, 52, 18, '#3a3036');
    for (let i = 0; i < 6; i++) p.r(8, 36 + i * 3, 48, 1, shade('#3a3036', 0.15 + i * 0.03));
    for (let x = 4; x < 60; x += 3) p.r(x, 30, 1, 12, G1);
    p.r(4, 30, 56, 1, G1); p.r(4, 41, 56, 1, G1);
    const stem = (x: number, dir: number) => {
      p.r(x, 10, 2, 32, G1); p.r(x, 10, 1, 32, G2);
      for (let i = 0; i < 6; i++) p.p(x + dir * (i > 2 ? 1 : 0) + (dir < 0 ? -1 : 2) * Math.floor(i / 3), 9 - i, G1);
      p.disc(x + dir * 3 + 1, 3, 2, '#e8955a'); p.p(x + dir * 3, 2, '#ffd48a');
    };
    stem(8, -1); stem(54, 1);
    p.r(10, 10, 44, 8, '#e9dcb8'); p.r(10, 10, 44, 1, G1); p.r(10, 17, 44, 1, G1);
    tinyText(p, 'METRO', 23, 12, G1);
    p.outline(INK);
    p.toTexture(scene, 'metroEntrance');
  }
  // 망원경 (동전식)
  {
    const p = new Px(14, 28);
    p.r(6, 12, 2, 14, '#5c6f7a'); p.r(3, 25, 8, 3, '#4a5560');
    p.r(2, 4, 10, 8, '#6f8a96'); p.r(2, 4, 10, 1, '#9ab3be'); p.r(0, 6, 3, 4, '#4a5560'); p.r(11, 5, 3, 3, '#4a5560');
    p.r(4, 7, 2, 2, '#2b3a55'); p.r(8, 7, 2, 2, '#2b3a55');
    p.outline(INK);
    p.toTexture(scene, 'telescope');
  }
  // 엽서 회전대
  {
    const p = new Px(16, 34);
    p.r(7, 2, 2, 30, P.iron); p.r(3, 31, 10, 3, P.iron);
    const cols = ['#e8955a', '#d9798b', '#7a8fb0', '#f4d48a', '#9bb57a', '#c06aa8'];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      const c = cols[(i + j * 2) % cols.length];
      p.r(1 + i * 8, 3 + j * 7, 6, 5, '#fff8ec'); p.r(2 + i * 8, 4 + j * 7, 4, 3, c);
    }
    p.outline(INK);
    p.toTexture(scene, 'postcardStand');
  }
  // 이젤
  {
    const p = new Px(18, 30);
    p.line(3, 29, 8, 2, P.wood); p.line(14, 29, 9, 2, P.wood); p.line(9, 4, 9, 29, P.woodDark);
    p.r(2, 4, 14, 12, '#fff8ec');
    p.r(3, 5, 12, 6, '#f2b279'); p.r(3, 9, 12, 2, '#d9798b'); p.r(3, 11, 12, 4, '#3a4d73');
    p.r(6, 7, 1, 6, '#2a1d23'); p.r(9, 6, 2, 7, '#e9dcb8'); p.r(12, 8, 1, 5, '#2a1d23');
    p.r(1, 16, 16, 2, P.wood);
    p.outline(INK);
    p.toTexture(scene, 'easel');
  }
  // 고양이 (4프레임: 꼬리)
  {
    const sheet = new Px(16 * 4, 12);
    for (let f = 0; f < 4; f++) {
      const p = new Px(16, 12);
      const C = '#3a3036', C2 = '#55494f';
      p.r(4, 5, 7, 6, C); p.r(5, 4, 5, 1, C); p.r(9, 1, 5, 5, C); p.p(9, 0, C); p.p(13, 0, C);
      p.r(5, 10, 2, 2, C); p.r(9, 10, 2, 2, C);
      p.p(10, 3, P.gold); p.p(12, 3, P.gold); p.r(6, 6, 3, 1, C2); p.r(11, 5, 2, 1, '#fff8ec');
      const tail = [[3, 9, 2, 8, 1, 7, 1, 6], [3, 9, 2, 8, 2, 7, 1, 6], [3, 9, 2, 9, 1, 9, 0, 8], [3, 9, 2, 8, 2, 7, 2, 6]][f];
      for (let i = 0; i < tail.length; i += 2) p.p(tail[i], tail[i + 1], C);
      p.outline(INK);
      sheet.draw(p, f * 16, 0);
    }
    sheet.toTexture(scene, 'cat', 16, 12);
  }
  // 캐리어
  {
    const p = new Px(12, 18);
    p.r(5, 0, 1, 4, '#5a5a62'); p.r(8, 0, 1, 4, '#5a5a62'); p.r(5, 0, 4, 1, '#5a5a62');
    p.r(2, 4, 9, 11, P.rose); p.r(2, 4, 9, 1, P.roseLight); p.r(9, 4, 2, 11, P.roseDark);
    p.r(4, 6, 1, 8, P.roseDark); p.r(7, 6, 1, 8, P.roseDark);
    p.r(3, 15, 2, 2, '#2a2a2e'); p.r(8, 15, 2, 2, '#2a2a2e');
    p.outline(INK);
    p.toTexture(scene, 'suitcase');
  }
  { const p = new Px(12, 18);
    p.r(5, 0, 1, 4, '#5a5a62'); p.r(8, 0, 1, 4, '#5a5a62'); p.r(5, 0, 4, 1, '#5a5a62');
    p.r(2, 4, 9, 11, '#7a8fb0'); p.r(2, 4, 9, 1, '#98aac6'); p.r(9, 4, 2, 11, '#58698a');
    p.r(4, 6, 1, 8, '#58698a'); p.r(7, 6, 1, 8, '#58698a'); p.r(3, 15, 2, 2, '#2a2a2e'); p.r(8, 15, 2, 2, '#2a2a2e');
    p.outline(INK); p.toTexture(scene, 'suitcase2'); }
  // 웅덩이
  {
    const p = new Px(36, 8);
    p.alpha(0.55, () => p.ellipse(18, 4, 17, 3, '#3a4d73'));
    p.alpha(0.5, () => p.r(10, 3, 12, 1, '#98a5ba'));
    p.toTexture(scene, 'puddle');
  }
  // 난간
  {
    const p = new Px(16, 14);
    p.r(0, 0, 16, 2, P.iron); p.r(0, 0, 16, 1, P.ironLight);
    for (let x = 1; x < 16; x += 3) p.r(x, 2, 1, 11, P.iron);
    p.r(0, 12, 16, 2, P.iron);
    p.disc(8, 7, 2, P.iron); p.p(8, 7, 'rgba(0,0,0,0)');
    p.toTexture(scene, 'railing');
  }
  // 비둘기 (2프레임: 고개)
  {
    const sheet = new Px(20, 8);
    for (let f = 0; f < 2; f++) {
      const p = new Px(10, 8);
      p.r(2, 3, 6, 3, '#8a8f9a'); p.r(1, 4, 2, 2, '#6a6f7a'); p.r(6 + f, 1 + f, 3, 3, '#7a7f8a'); p.p(9, 2 + f, '#e8955a');
      p.r(4, 6, 1, 2, '#c0704e'); p.r(6, 6, 1, 2, '#c0704e'); p.p(4, 4, '#a9c0b8');
      p.outline(INK);
      sheet.draw(p, f * 10, 0);
    }
    sheet.toTexture(scene, 'pigeon', 10, 8);
  }
}

/** 추가 타일: 산울타리, 연석 */
export function buildExtraTiles(scene: Phaser.Scene) {
  const h = new Px(24, 16);
  h.r(0, 3, 24, 13, '#3e5a3a'); h.r(0, 3, 24, 2, '#5a7a4a');
  for (let x = 0; x < 24; x += 6) { h.r(x, 1, 4, 3, '#4a6a42'); h.p(x + 1, 1, '#6f8f5a'); }
  h.dither(0, 6, 24, 10, '#34503a', 0.3);
  h.toTexture(scene, 'hedge');
  const c = new Px(16, 2);
  c.r(0, 0, 16, 1, '#b8a68e'); c.r(0, 1, 16, 1, '#7c6a58');
  c.toTexture(scene, 'curb');
}
