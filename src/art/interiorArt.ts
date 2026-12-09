import Phaser from 'phaser';
import { Px, P } from './Px';
import { rng, shade } from '../core/util';
import { tinyText } from './tinyFont';

const INK = '#2a1d23';
const GLASS = ['#2c4a9a', '#3a5fc0', '#a8283a', '#c8384a', '#e0a83a', '#f2c85a', '#3e7a4a', '#6a3a8a', '#e8955a'];

/** 뾰족 아치 모양 안쪽인지 */
function inLancet(x: number, y: number, w: number, h: number) {
  const cx = (w - 1) / 2;
  const archH = w * 0.9;
  if (y >= archH) return x >= 0 && x < w;
  const t = 1 - y / archH;
  const half = (w / 2) * Math.sqrt(Math.max(0, 1 - t * t * 0.95));
  return Math.abs(x - cx) <= half;
}

function stainedLancet(p: Px, ox: number, oy: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  const cell = 3;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inLancet(x, y, w, h)) continue;
      const cxi = Math.floor(x / cell), cyi = Math.floor(y / cell);
      const hash = Math.abs(Math.sin(cxi * 12.9898 + cyi * 78.233 + seed) * 43758.5453) % 1;
      let c = GLASS[Math.floor(hash * GLASS.length)];
      // 가운데 메달리온
      const my = h * 0.55, dy = y - my, dx = x - w / 2;
      if (dx * dx + dy * dy < (w * 0.38) ** 2) c = hash > 0.5 ? '#f2c85a' : '#c8384a';
      if (x % cell === 0 || y % cell === 0) c = '#1e1a22';
      p.p(ox + x, oy + y, c);
    }
  void r;
  // 테두리
  for (let y = 0; y < h; y++)
    for (let x = -1; x <= w; x++)
      if (!inLancet(x, y, w, h) && (inLancet(x - 1, y, w, h) || inLancet(x + 1, y, w, h) || inLancet(x, y + 1, w, h)))
        p.p(ox + x, oy + y, '#3a322e');
}

export function buildInteriorTextures(scene: Phaser.Scene) {
  // ───────── 성당 ─────────
  {
    const W = 800, H = 126;
    const p = new Px(W, H);
    p.vgrad(0, 0, W, H, ['#2a2430', '#4a3f42', '#6e625a', '#857869']);
    // 벽돌 결
    for (let y = 22; y < H; y += 6) p.dither(0, y, W, 1, '#5a4e4a', 0.5, y);
    for (let y = 22; y < H; y += 12) for (let x = (y / 12) % 2 ? 0 : 8; x < W; x += 16) p.vline(x, y, y + 5, '#5a4e4a');
    // 볼트 천장 리브
    for (let x = 0; x < W; x += 96) {
      for (let i = 0; i < 48; i++) {
        const yy = Math.round(20 - Math.sin((i / 48) * Math.PI) * 18);
        p.p(x + i, yy, '#8a7e72'); p.p(x + 96 - i, yy, '#8a7e72');
      }
    }
    // 아케이드: 기둥 사이 뾰족 아치 + 측랑 창
    for (let bx = 0; bx < W; bx += 96) {
      const ax = bx + 18, aw = 60;
      for (let y = 0; y < 80; y++)
        for (let x = 0; x < aw; x++)
          if (inLancet(x, y, aw, 80)) p.p(ax + x, 40 + y, y < 30 ? '#2a2228' : '#33292c');
      stainedLancet(p, ax + 22, 56, 16, 34, bx + 3);
      // 고측창
      stainedLancet(p, bx + 34, 22, 10, 22, bx + 11);
      stainedLancet(p, bx + 52, 22, 10, 22, bx + 17);
    }
    // 기둥
    for (let bx = 0; bx <= W; bx += 96) {
      p.r(bx - 7, 14, 14, H - 14, '#8f8274');
      p.r(bx - 7, 14, 3, H - 14, '#ab9e8e');
      p.r(bx + 4, 14, 3, H - 14, '#6e6258');
      p.r(bx - 9, 34, 18, 4, '#a89a88'); p.r(bx - 9, 37, 18, 1, '#6e6258');
      p.r(bx - 9, H - 6, 18, 6, '#a89a88');
      for (let k = -4; k <= 4; k += 4) p.vline(bx + k, 38, H - 7, '#7a6e62');
    }
    p.toTexture(scene, 'cathedralWall');
  }
  // 장미창
  {
    const S = 76;
    const p = new Px(S, S);
    const c = S / 2;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const dx = x - c + 0.5, dy = y - c + 0.5;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > c - 1) continue;
        const a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
        const ring = Math.floor(d / 7);
        const seg = Math.floor(a * (8 + ring * 4));
        let col = GLASS[(seg + ring * 3) % GLASS.length];
        if (d < 6) col = '#f2c85a';
        const edge = (d % 7) < 1 || ((a * (8 + ring * 4)) % 1) < 0.08;
        if (edge || d > c - 3) col = '#2a242a';
        p.p(x, y, col);
      }
    p.toTexture(scene, 'roseWindow');
  }
  // 성당 바닥
  {
    const p = new Px(32, 16);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const c = (i + j) % 2 ? '#a89684' : '#c4b29a';
      p.r(i * 8, j * 8, 8, 8, c); p.hline(i * 8, i * 8 + 7, j * 8, shade(c, 0.12)); p.vline(i * 8 + 7, j * 8, j * 8 + 7, shade(c, -0.15));
    }
    p.toTexture(scene, 'cathedralFloor');
  }
  // 나무 의자 (신도석)
  {
    const p = new Px(60, 22);
    const W = '#6a4228', WL = '#8c5a3a', WD = '#4a2c1c';
    p.r(2, 0, 56, 8, W); p.r(2, 0, 56, 1, WL); p.r(2, 7, 56, 1, WD);
    p.r(2, 10, 56, 4, W); p.r(2, 10, 56, 1, WL);
    p.r(2, 14, 56, 2, WD);
    p.r(0, 0, 3, 22, WD); p.r(57, 0, 3, 22, WD); p.r(0, 0, 3, 1, WL); p.r(57, 0, 3, 1, WL);
    for (let x = 8; x < 56; x += 12) p.vline(x, 1, 6, WD);
    p.outline(INK);
    p.toTexture(scene, 'pew');
  }
  // 촛대 (봉헌초 진열대)
  {
    const p = new Px(56, 30);
    const I = '#3a3034', IL = '#5a4e52';
    p.r(2, 10, 52, 3, I); p.r(0, 18, 56, 3, I); p.r(2, 10, 52, 1, IL); p.r(0, 18, 56, 1, IL);
    p.r(4, 21, 2, 9, I); p.r(50, 21, 2, 9, I); p.r(27, 13, 2, 17, I);
    p.r(1, 26, 54, 2, I);
    p.r(20, 1, 16, 6, '#7a5238'); p.r(20, 1, 16, 1, '#a8764e'); tinyText(p, 'VOEU', 21, 2, P.gold);
    p.outline(INK);
    p.toTexture(scene, 'candleRack');
  }
  // 작은 초 + 불꽃(3프레임)
  {
    const p = new Px(4, 8);
    p.r(0, 2, 4, 6, '#f3e6cc'); p.r(0, 2, 1, 6, '#fff8ec'); p.r(3, 2, 1, 6, '#d4bd96'); p.p(2, 1, INK);
    p.toTexture(scene, 'votive');
    const f = new Px(15, 6);
    const frames = [[1, 0, 1, 1, 0, 2, 1, 2, 2, 2, 1, 3, 1, 4], [1, 1, 0, 2, 1, 2, 1, 3, 2, 3, 1, 4], [1, 0, 2, 1, 1, 1, 1, 2, 0, 3, 1, 3, 1, 4]];
    frames.forEach((fr, i) => {
      for (let k = 0; k < fr.length; k += 2) f.p(i * 5 + fr[k] + 1, fr[k + 1], k > fr.length - 5 ? '#fff2c0' : '#f2a03a');
      f.p(i * 5 + 2, 4, '#fff8ec');
    });
    f.toTexture(scene, 'flame', 5, 6);
  }
  // 제단
  {
    const p = new Px(72, 40);
    p.r(4, 14, 64, 26, '#cdbca2'); p.r(4, 14, 64, 2, '#e8dcc4'); p.r(62, 14, 6, 26, '#a89680');
    p.r(2, 12, 68, 3, '#f3e6cc'); p.r(10, 15, 52, 14, '#f8f2e4'); p.r(10, 28, 52, 2, '#c9a04a');
    p.r(32, 17, 8, 9, '#c9a04a'); p.r(35, 15, 2, 13, '#c9a04a'); p.r(33, 19, 6, 2, '#c9a04a');
    p.r(12, 4, 3, 8, '#f3e6cc'); p.r(57, 4, 3, 8, '#f3e6cc'); p.r(11, 11, 5, 1, '#c9a04a'); p.r(56, 11, 5, 1, '#c9a04a');
    p.outline(INK);
    p.toTexture(scene, 'altar');
  }
  // 성모상 (단순화)
  {
    const p = new Px(20, 46);
    p.r(4, 38, 12, 8, '#a89a88'); p.r(3, 36, 14, 2, '#c4b29a');
    p.r(6, 12, 8, 24, '#e8e0d0'); p.r(5, 18, 10, 18, '#e8e0d0'); p.r(12, 12, 3, 24, '#c9bfae');
    p.disc(10, 8, 3, '#efe6d6'); p.r(6, 5, 8, 8, '#d9d0c0'); p.r(8, 7, 4, 5, '#efe6d6');
    p.r(8, 20, 4, 3, '#efe6d6');
    p.outline(INK);
    p.toTexture(scene, 'statue');
  }

  // ───────── 공항 ─────────
  {
    const W = 960, H = 120;
    const p = new Px(W, H);
    p.r(0, 0, W, H, '#d8d4cc');
    p.r(0, 0, W, 10, '#b8b4ae'); for (let x = 0; x < W; x += 40) { p.r(x + 10, 3, 20, 3, '#fff8ec'); }
    // 유리벽(배경은 투명 → 하늘이 비침)
    const g = p.g;
    g.clearRect(0, 12, W, 78);
    for (let x = 0; x < W; x += 48) { p.r(x, 12, 4, 78, '#8a96a6'); p.r(x, 12, 1, 78, '#b8c2ce'); }
    p.r(0, 12, W, 3, '#8a96a6'); p.r(0, 50, W, 2, '#8a96a6'); p.r(0, 88, W, 4, '#8a96a6');
    p.r(0, 92, W, 28, '#c8c2b8'); p.r(0, 92, W, 2, '#e8e2d8');
    for (let x = 0; x < W; x += 24) p.vline(x, 94, H - 1, '#b8b2a8');
    p.toTexture(scene, 'airportWall');
  }
  {
    // 활주로의 비행기 (창밖)
    const p = new Px(140, 40);
    p.r(10, 20, 110, 12, '#f3f0ea'); p.disc(118, 26, 6, '#f3f0ea'); p.r(4, 22, 10, 8, '#e8e4dc');
    p.r(10, 28, 110, 4, '#d8d4cc'); p.r(14, 23, 96, 2, P.rose);
    for (let x = 30; x < 108; x += 6) p.r(x, 21, 2, 2, '#3a4d73');
    p.r(112, 22, 6, 3, '#3a4d73');
    p.r(8, 2, 10, 20, '#f3f0ea'); p.r(10, 2, 6, 18, P.rose); p.r(2, 20, 12, 4, '#e8e4dc');
    p.r(50, 30, 40, 4, '#d8d4cc'); p.r(60, 34, 12, 4, '#9aa4b0');
    p.r(40, 34, 2, 5, '#3a3a3a'); p.r(100, 34, 2, 5, '#3a3a3a');
    p.outline('#5a6470');
    p.toTexture(scene, 'planeOutside');
  }
  {
    const p = new Px(84, 44);
    p.r(0, 0, 84, 44, '#1e2230'); p.r(0, 0, 84, 7, '#2e3446'); tinyText(p, 'DEPARTURES', 22, 1, '#f3e6cc');
    const rows = [['PARIS', '0925', 'BOARDING'], ['LONDON', '0940', 'ON TIME'], ['ROMA', '1005', 'ON TIME'], ['TOKYO', '1020', 'DELAYED'], ['NEW YORK', '1050', 'ON TIME']];
    rows.forEach((rw, i) => {
      const y = 10 + i * 7;
      tinyText(p, rw[0], 2, y, i === 0 ? '#ffd86a' : '#e8c860');
      tinyText(p, rw[1], 36, y, '#e8c860');
      tinyText(p, rw[2], 54, y, i === 0 ? '#9be08a' : rw[2] === 'DELAYED' ? '#e87a6a' : '#e8c860');
    });
    p.r(0, 43, 84, 1, '#0a0c12');
    p.outline(INK);
    p.toTexture(scene, 'departureBoard');
  }
  {
    const p = new Px(72, 32);
    p.r(0, 10, 72, 22, '#e8e2d8'); p.r(0, 10, 72, 2, '#fff8ec'); p.r(0, 26, 72, 6, '#b8b2a8');
    p.r(4, 14, 64, 6, '#22304f'); tinyText(p, 'CHECK-IN', 20, 15, '#f3e6cc');
    p.r(8, 2, 10, 8, '#3a3a40'); p.r(9, 3, 8, 5, '#7ab0d8'); p.r(52, 2, 10, 8, '#3a3a40'); p.r(53, 3, 8, 5, '#7ab0d8');
    p.r(28, 22, 16, 4, '#8a8a90');
    p.outline(INK);
    p.toTexture(scene, 'checkin');
  }
  {
    const p = new Px(66, 18);
    for (let i = 0; i < 5; i++) {
      const x = 2 + i * 12.5;
      p.r(x, 2, 11, 7, '#4a5a7a'); p.r(x, 2, 11, 1, '#6a7a9a'); p.r(x, 9, 11, 3, '#3a4a6a');
    }
    p.r(0, 12, 66, 2, '#9aa4b0'); p.r(6, 14, 2, 4, '#7a848f'); p.r(58, 14, 2, 4, '#7a848f');
    p.outline(INK);
    p.toTexture(scene, 'airportChairs');
  }
  {
    const p = new Px(44, 40);
    p.r(4, 18, 36, 22, '#e8e2d8'); p.r(4, 18, 36, 2, '#fff8ec'); p.r(4, 34, 36, 6, '#b8b2a8');
    p.r(16, 0, 2, 18, '#7a848f'); p.r(26, 0, 2, 18, '#7a848f');
    p.r(8, 2, 28, 10, '#22304f'); tinyText(p, 'GATE 24', 9, 5, '#ffd86a');
    p.r(30, 13, 8, 5, '#3a3a40'); p.r(31, 14, 6, 3, '#7ab0d8');
    p.outline(INK);
    p.toTexture(scene, 'gateDesk');
  }
  {
    const p = new Px(32, 16);
    p.r(0, 0, 32, 16, '#e4e0d8');
    p.hline(0, 31, 0, '#f4f0e8'); p.vline(15, 0, 15, '#cfcac0'); p.vline(31, 0, 15, '#cfcac0'); p.hline(0, 31, 15, '#cfcac0');
    p.alpha(0.5, () => p.r(3, 3, 6, 1, '#ffffff'));
    p.toTexture(scene, 'airportFloor');
  }
  {
    // 큰 화분
    const p = new Px(20, 34);
    p.r(4, 22, 12, 12, '#7a5238'); p.r(4, 22, 12, 2, '#a8764e');
    const r = rng(77);
    for (let i = 0; i < 12; i++) { const a = r() * Math.PI - Math.PI; const len = 8 + r() * 10; p.line(10, 22, 10 + Math.cos(a) * len, 22 + Math.sin(a) * len, i % 2 ? '#4a6640' : '#6f8f5a'); }
    p.outline(INK);
    p.toTexture(scene, 'bigPlant');
  }

  // ───────── 숙소 ─────────
  {
    const W = 320, H = 120;
    const p = new Px(W, H);
    p.r(0, 0, W, H, '#ecdcc0');
    for (let y = 4; y < 86; y += 10) for (let x = (y / 10) % 2 ? 5 : 0; x < W; x += 10) { p.p(x, y, '#d99aa0'); p.p(x + 1, y + 1, '#8fae84'); p.p(x - 1, y + 1, '#8fae84'); }
    p.r(0, 0, W, 4, '#f8eed8'); p.r(0, 4, W, 1, '#c9b48c');
    p.r(0, 86, W, 34, '#c9a98a'); p.r(0, 86, W, 2, '#e8d6b4'); p.r(0, 118, W, 2, '#8a6a4a');
    for (let x = 6; x < W; x += 28) { p.r(x, 92, 22, 20, '#bd9c7c'); p.r(x, 92, 22, 1, '#d9bc9c'); }
    // 창문 (프렌치 창 — 바깥이 보이도록 투명)
    const wx = 112, wy = 12, ww = 64, wh = 72;
    p.r(wx - 6, wy - 6, ww + 12, wh + 10, '#f8f2e4');
    p.r(wx - 6, wy - 6, ww + 12, 2, '#fffaf0');
    p.g.clearRect(wx, wy, ww, wh);
    p.r(wx + ww / 2 - 1, wy, 3, wh, '#f8f2e4');
    for (let y = wy + 18; y < wy + wh; y += 18) p.r(wx, y, ww, 2, '#f8f2e4');
    // 커튼
    p.r(wx - 18, wy - 8, 14, wh + 14, '#d9798b'); p.r(wx + ww + 4, wy - 8, 14, wh + 14, '#d9798b');
    for (let x = 0; x < 14; x += 3) { p.vline(wx - 18 + x, wy - 8, wy + wh + 5, '#c06a7c'); p.vline(wx + ww + 4 + x, wy - 8, wy + wh + 5, '#c06a7c'); }
    p.r(wx - 22, wy - 10, ww + 44, 3, '#7a5238');
    // 액자
    p.r(30, 24, 30, 22, '#7a5238'); p.r(33, 27, 24, 16, '#f2b279'); p.r(33, 36, 24, 7, '#6f8f5a'); p.r(44, 29, 2, 10, '#5e4033');
    p.r(240, 20, 22, 28, '#c9a04a'); p.r(242, 22, 18, 24, '#3a4d73'); p.disc(251, 30, 4, '#f3e6cc');
    p.toTexture(scene, 'roomWall');
  }
  {
    const p = new Px(32, 16);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const c = (i + j) % 2 ? '#a8764e' : '#94643e';
      p.r(i * 8, j * 4, 8, 4, c); p.hline(i * 8, i * 8 + 7, j * 4, shade(c, 0.15)); p.vline(i * 8 + 7, j * 4, j * 4 + 3, shade(c, -0.2));
    }
    p.toTexture(scene, 'parquet');
  }
  {
    const p = new Px(100, 48);
    p.r(0, 0, 8, 48, '#6a4228'); p.r(1, 0, 6, 2, '#8c5a3a');
    p.r(8, 18, 90, 22, '#fff8ec'); p.r(8, 26, 90, 20, '#e39aa6'); p.r(8, 26, 90, 2, '#f3b8c2');
    for (let x = 12; x < 96; x += 10) p.vline(x, 28, 45, '#d0889a');
    p.r(12, 12, 24, 12, '#fff8ec'); p.r(12, 12, 24, 2, '#ffffff'); p.r(40, 12, 24, 12, '#fff8ec'); p.r(40, 12, 24, 2, '#ffffff');
    p.r(8, 44, 90, 4, '#6a4228'); p.r(94, 20, 6, 28, '#6a4228');
    p.outline(INK);
    p.toTexture(scene, 'bed');
  }
  {
    const p = new Px(22, 40);
    p.r(2, 18, 18, 22, '#8c5a3a'); p.r(2, 18, 18, 2, '#a8764e'); p.r(4, 24, 14, 6, '#6a4228'); p.p(11, 27, P.gold);
    p.r(9, 8, 4, 10, '#c9a04a'); p.r(4, 0, 14, 9, '#f4d48a'); p.r(4, 0, 14, 1, '#fff2c0');
    p.outline(INK);
    p.toTexture(scene, 'nightstand');
  }
  {
    const p = new Px(26, 24);
    p.r(1, 2, 24, 16, '#d9798b'); p.r(1, 2, 24, 2, '#eda7b1'); p.r(1, 10, 24, 8, '#a8566a');
    p.r(4, 6, 18, 4, '#fff8ec'); p.r(6, 7, 3, 2, P.gold); p.r(12, 7, 6, 2, '#7a8fb0');
    p.r(2, 18, 3, 3, '#2a2a2e'); p.r(21, 18, 3, 3, '#2a2a2e');
    p.outline(INK);
    p.toTexture(scene, 'suitcaseOpen');
  }

  // ───────── 비행기 창(기내) ─────────
  {
    const W = 320, H = 180;
    const p = new Px(W, H);
    p.vgrad(0, 0, W, H, ['#e8e0d0', '#d8cebc', '#c4b8a4']);
    for (let y = 0; y < H; y += 3) p.dither(0, y, W, 1, '#d0c6b2', 0.3, y);
    const cx = 160, cy = 86, rx = 52, ry = 66;
    // 창 테두리
    for (let y = -ry - 8; y <= ry + 8; y++) for (let x = -rx - 8; x <= rx + 8; x++) {
      const d = (x * x) / ((rx + 8) ** 2) + (y * y) / ((ry + 8) ** 2);
      if (d <= 1) p.p(cx + x, cy + y, d > 0.86 ? '#b8ac98' : '#f2ece0');
    }
    const g = p.g;
    g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip(); g.clearRect(0, 0, W, H); g.restore();
    // 창 가리개
    p.r(cx - rx + 6, cy - ry - 6, rx * 2 - 12, 10, '#e8e2d6'); p.r(cx - 6, cy - ry + 2, 12, 2, '#b8ac98');
    // 좌석 등받이 실루엣
    p.r(0, 120, 56, 60, '#2f3856'); p.r(0, 120, 56, 3, '#4a5a7a'); p.r(264, 120, 56, 60, '#2f3856'); p.r(264, 120, 56, 3, '#4a5a7a');
    p.toTexture(scene, 'cabin');
  }
}
