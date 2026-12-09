import Phaser from 'phaser';
import { Px, P } from './Px';
import { rng, shade } from '../core/util';
import { tinyText, tinyWidth } from './tinyFont';

const INK = '#2a1d23';

export interface BuildingOpts {
  floors: number;
  bays: number;
  seed: number;
  facade?: string;
  shop?: 'cafe' | 'boulangerie' | 'fleurs' | 'souvenirs' | 'hotel' | 'brasserie' | 'librairie' | 'creperie' | 'none';
  shopColor?: string;
  sign?: string;
  awning?: [string, string] | null;
  roof?: 'mansard' | 'tile';
  shutters?: string | null;
  ivy?: boolean;
}

const SHOP_DEFAULTS: Record<string, { color: string; sign: string; awning: [string, string] | null }> = {
  cafe: { color: '#7a2f34', sign: 'CAFE', awning: ['#b84a46', '#f3e6cc'] },
  brasserie: { color: '#22304f', sign: 'BRASSERIE', awning: ['#22304f', '#f3e6cc'] },
  boulangerie: { color: '#3a4d73', sign: 'BOULANGERIE', awning: null },
  fleurs: { color: '#3e5d4a', sign: 'FLEURS', awning: ['#5f7d4e', '#f3e6cc'] },
  souvenirs: { color: '#8a4a2e', sign: 'SOUVENIRS', awning: ['#d9798b', '#fff8ec'] },
  hotel: { color: '#2e2a30', sign: 'HOTEL', awning: null },
  librairie: { color: '#4f3427', sign: 'LIBRAIRIE', awning: null },
  creperie: { color: '#a8566a', sign: 'CREPERIE', awning: ['#e8955a', '#fff8ec'] },
};

const BAY = 14;
const FLOOR = 22;
const ROOF = 26;
const GROUND = 32;

export function buildingSize(o: BuildingOpts) {
  return { w: o.bays * BAY + 8, h: ROOF + o.floors * FLOOR + GROUND };
}

/** 오스만 양식 파리 건물. key 와 key_lit(밤에 켜지는 창문) 텍스처를 만든다. */
export function buildBuilding(scene: Phaser.Scene, key: string, o: BuildingOpts) {
  const { w, h } = buildingSize(o);
  const p = new Px(w, h);
  const lit = new Px(w, h);
  const r = rng(o.seed);
  const facade = o.facade ?? ['#eadcc0', '#e3d2b2', '#efe2c8', '#dccaa6'][o.seed % 4];
  const fDark = shade(facade, -0.12), fLight = shade(facade, 0.18), fDeep = shade(facade, -0.28);
  const roofStyle = o.roof ?? 'mansard';
  const roofC = roofStyle === 'mansard' ? P.zinc : P.terracotta;
  const roofD = shade(roofC, -0.2), roofL = shade(roofC, 0.18);
  const warmA = ['#ffd47a', '#ffc766', '#ffe0a0', '#f6b25e'];

  // ── 지붕 ──
  const inset = 6;
  for (let y = 4; y < ROOF - 3; y++) {
    const t = (y - 4) / (ROOF - 7);
    const x0 = Math.round(inset - t * (inset - 2));
    p.r(x0, y, w - x0 * 2, 1, roofC);
  }
  if (roofStyle === 'mansard') for (let x = 4; x < w - 4; x += 3) p.vline(x, 6, ROOF - 4, roofD);
  else for (let y = 6; y < ROOF - 4; y += 3) p.hline(4, w - 5, y, roofD);
  p.hline(inset, w - inset - 1, 4, roofL);
  // 굴뚝
  const chimneys = 1 + Math.floor(r() * 2);
  for (let i = 0; i < chimneys; i++) {
    const cx = 8 + Math.floor(r() * (w - 22));
    p.r(cx, 0, 8, 6, shade(facade, -0.05)); p.r(cx, 0, 8, 1, fLight); p.r(cx + 6, 0, 2, 6, fDark);
    p.r(cx + 1, -1 + 0, 2, 1, P.terracotta); p.r(cx + 4, 0, 2, 1, P.terracotta);
  }
  // 지붕창(도머)
  for (let b = 0; b < o.bays; b++) {
    if (b % 2 === 1 && o.bays > 2) continue;
    const dx = 4 + b * BAY + 3;
    p.r(dx, 9, 8, 12, fLight); p.r(dx - 1, 8, 10, 2, roofD); p.p(dx + 3, 7, roofD); p.p(dx + 4, 7, roofD);
    p.r(dx + 2, 11, 4, 8, P.glass); p.r(dx + 2, 11, 1, 3, P.glassLight); p.vline(dx + 4, 11, 18, fLight);
    if (r() < 0.45) lit.r(dx + 2, 11, 4, 8, warmA[Math.floor(r() * 4)]);
  }
  // 처마 코니스
  p.r(0, ROOF - 3, w, 3, fLight); p.r(0, ROOF - 1, w, 1, fDark); p.r(0, ROOF, w, 1, fDeep);

  // ── 층 ──
  for (let f = 0; f < o.floors; f++) {
    const y0 = ROOF + f * FLOOR;
    p.r(0, y0 + 1, w, FLOOR - 1, facade);
    for (let y = y0 + 4; y < y0 + FLOOR; y += 4) p.dither(0, y, w, 1, fDark, 0.6, f);
    p.r(0, y0, w, 1, fDark);
    p.r(w - 2, y0, 2, FLOOR, fDark);
    p.r(0, y0, 1, FLOOR, fLight);
    const noble = f === 1 || f === o.floors - 1;
    for (let b = 0; b < o.bays; b++) {
      const wx = 4 + b * BAY + 3;
      const wy = y0 + 4;
      // 창틀 & 장식
      p.r(wx - 1, wy - 1, 10, 16, fLight);
      p.r(wx - 2, wy - 3, 12, 2, fLight); p.r(wx - 2, wy - 2, 12, 1, fDark);
      if (f === 1) { p.r(wx + 3, wy - 5, 2, 2, fLight); }
      p.r(wx, wy, 8, 14, P.glass);
      p.r(wx + 1, wy + 1, 2, 4, P.glassLight); p.p(wx + 5, wy + 8, P.glassLight);
      p.vline(wx + 4, wy, wy + 13, fLight); p.hline(wx, wx + 7, wy + 5, fLight);
      // 덧창
      if (o.shutters) { p.r(wx - 4, wy, 3, 14, o.shutters); p.r(wx + 9, wy, 3, 14, o.shutters); for (let k = 1; k < 14; k += 2) { p.p(wx - 3, wy + k, shade(o.shutters, -0.25)); p.p(wx + 10, wy + k, shade(o.shutters, -0.25)); } }
      // 밤 창문
      if (r() < 0.62) {
        const c = warmA[Math.floor(r() * 4)];
        lit.r(wx, wy, 8, 14, c);
        lit.vline(wx + 4, wy, wy + 13, shade(c, -0.35)); lit.hline(wx, wx + 7, wy + 5, shade(c, -0.35));
        if (r() < 0.5) { lit.r(wx, wy, 2, 14, shade(c, 0.25)); lit.r(wx + 6, wy, 2, 14, shade(c, 0.25)); }
        if (r() < 0.2) lit.r(wx + 2, wy + 8, 3, 6, shade(c, -0.5));
      }
      // 개별 난간
      if (!noble) {
        p.r(wx - 1, wy + 10, 10, 1, P.iron);
        for (let k = 0; k < 10; k += 2) p.vline(wx - 1 + k, wy + 10, wy + 13, P.iron);
        p.r(wx - 1, wy + 13, 10, 1, P.iron);
      }
    }
    if (noble) {
      const by = y0 + 14;
      p.r(0, by + 4, w, 2, fLight); p.r(0, by + 6, w, 1, fDeep);
      p.r(0, by, w, 1, P.iron);
      for (let x = 1; x < w; x += 2) p.vline(x, by, by + 3, P.iron);
      for (let x = 3; x < w; x += 8) { p.p(x, by + 1, P.ironLight); p.p(x + 1, by + 2, P.ironLight); }
    }
    if (o.ivy && f >= o.floors - 2) {
      for (let i = 0; i < 26; i++) {
        const ix = Math.floor(r() * w), iy = y0 + Math.floor(r() * FLOOR);
        p.disc(ix, iy, 1 + Math.floor(r() * 2), r() > 0.5 ? '#4a6640' : '#6f8f5a');
      }
    }
  }

  // ── 1층(상점) ──
  const g0 = ROOF + o.floors * FLOOR;
  p.r(0, g0, w, GROUND, shade(facade, -0.06));
  for (let y = g0 + 3; y < h; y += 4) p.hline(0, w - 1, y, fDark);
  p.r(0, g0, w, 2, fLight); p.r(0, g0 + 2, w, 1, fDeep);
  p.r(w - 2, g0, 2, GROUND, fDark);
  const shop = o.shop ?? 'none';
  if (shop !== 'none') {
    const def = SHOP_DEFAULTS[shop];
    const sc = o.shopColor ?? def.color;
    const sign = o.sign ?? def.sign;
    const sx = 3, sw = w - 6;
    p.r(sx, g0 + 4, sw, GROUND - 4, sc);
    p.r(sx, g0 + 4, sw, 1, shade(sc, 0.25));
    // 간판
    p.r(sx + 2, g0 + 5, sw - 4, 7, shade(sc, -0.2));
    const tw = tinyWidth(sign);
    tinyText(p, sign, sx + Math.floor((sw - tw) / 2), g0 + 6, P.gold);
    lit.alpha(0.9, () => tinyText(lit, sign, sx + Math.floor((sw - tw) / 2), g0 + 6, '#ffe6a0'));
    // 쇼윈도 & 문
    const doorBay = Math.floor(o.bays / 2);
    for (let b = 0; b < o.bays; b++) {
      const bx = 4 + b * BAY + 1;
      const by = g0 + 14;
      if (b === doorBay) {
        p.r(bx + 2, by - 1, 9, h - by + 1, shade(sc, -0.35));
        p.r(bx + 3, by, 7, 9, '#4b6185'); p.r(bx + 3, by, 2, 9, '#6f86a8');
        lit.r(bx + 3, by, 7, 9, '#ffd88a');
        p.p(bx + 9, by + 12, P.gold);
        continue;
      }
      p.r(bx, by, 12, 15, '#33405a');
      p.r(bx, by, 12, 1, shade(sc, 0.3)); p.r(bx, by + 15, 12, 2, shade(sc, -0.2));
      // 안쪽 풍경 (낮)
      p.r(bx + 1, by + 9, 10, 1, '#5a4a40');
      if (shop === 'boulangerie' || shop === 'creperie') for (let k = 0; k < 4; k++) p.r(bx + 1 + k * 3, by + 7, 2, 2, '#d9a050');
      if (shop === 'fleurs') for (let k = 0; k < 5; k++) p.p(bx + 1 + k * 2, by + 7 + (k % 2), ['#d9798b', '#f4d48a', '#fff8ec'][k % 3]);
      if (shop === 'souvenirs') for (let k = 0; k < 3; k++) p.r(bx + 2 + k * 3, by + 4, 2, 5, ['#e8955a', '#7a8fb0', '#f4d48a'][k]);
      if (shop === 'librairie') for (let k = 0; k < 5; k++) p.r(bx + 1 + k * 2, by + 3 + (k % 2), 2, 6, ['#b84a46', '#22304f', '#6f8f5a', '#e8955a', '#f3e6cc'][k]);
      p.r(bx + 1, by + 1, 2, 5, '#6f86a8'); p.p(bx + 3, by + 1, '#6f86a8');
      // 밤: 따뜻한 실내
      lit.r(bx, by, 12, 15, '#f8c870');
      lit.r(bx, by + 9, 12, 6, '#e8a850');
      lit.r(bx + 3 + (b % 3), by + 5, 3, 10, '#a86a3a');
      lit.p(bx + 4 + (b % 3), by + 4, '#a86a3a');
    }
    // 차양
    const aw = o.awning === undefined ? def.awning : o.awning;
    if (aw) {
      const ay = g0 + 12;
      for (let x = 0; x < w; x++) {
        const c = Math.floor(x / 4) % 2 ? aw[1] : aw[0];
        p.vline(x, ay, ay + 5, c);
        if (x % 4 === 1 || x % 4 === 2) p.p(x, ay + 6, c);
      }
      p.hline(0, w - 1, ay, shade(aw[0], -0.3));
      p.dither(0, ay + 1, w, 2, 'rgba(0,0,0,0.0)', 0);
    }
  } else {
    // 주거용: 대문 + 철창 창문
    const doorBay = Math.floor(o.bays / 2);
    for (let b = 0; b < o.bays; b++) {
      const bx = 4 + b * BAY + 2;
      if (b === doorBay) {
        const dc = ['#2f4a5a', '#3e5d4a', '#5e3a28', '#22304f'][o.seed % 4];
        p.r(bx, g0 + 8, 10, GROUND - 8, dc); p.r(bx + 1, g0 + 7, 8, 1, dc); p.r(bx + 2, g0 + 6, 6, 1, dc);
        p.vline(bx + 5, g0 + 8, h - 1, shade(dc, -0.3)); p.r(bx + 1, g0 + 12, 3, 6, shade(dc, 0.15)); p.r(bx + 6, g0 + 12, 3, 6, shade(dc, 0.15));
        p.p(bx + 4, g0 + 20, P.gold); p.p(bx + 6, g0 + 20, P.gold);
        p.r(bx - 1, g0 + 5, 12, 1, fLight);
        continue;
      }
      p.r(bx, g0 + 8, 9, 14, P.glass); p.r(bx + 1, g0 + 9, 2, 3, P.glassLight);
      for (let k = 0; k < 9; k += 2) p.vline(bx + k, g0 + 8, g0 + 21, P.iron);
      if (r() < 0.5) lit.r(bx, g0 + 8, 9, 14, warmA[Math.floor(r() * 4)]);
      for (let k = 0; k < 9; k += 2) lit.vline(bx + k, g0 + 8, g0 + 21, P.iron);
    }
  }
  p.outline(INK);
  p.toTexture(scene, key);
  lit.toTexture(scene, key + '_lit');
  return { w, h };
}

/** 멀리 보이는 건물 실루엣 줄 (패럴랙스 배경용) */
export function buildSkyline(scene: Phaser.Scene, key: string, w: number, h: number, seed: number, col: string, winCol: string | null, density = 0.5) {
  const p = new Px(w, h);
  const lit = new Px(w, h);
  const r = rng(seed);
  let x = 0;
  while (x < w) {
    const bw = 18 + Math.floor(r() * 26);
    const bh = Math.floor(h * (0.45 + r() * 0.45));
    const top = h - bh;
    p.r(x, top + 5, bw, bh - 5, col);
    // 맨사드 지붕
    for (let k = 0; k < 5; k++) p.r(x + 4 - Math.min(4, k), top + k, bw - (8 - Math.min(4, k) * 2), 1, col);
    if (r() < 0.7) { const cx = x + 3 + Math.floor(r() * (bw - 8)); p.r(cx, top - 3, 4, 4, col); }
    if (r() < 0.5) { const dx = x + 5 + Math.floor(r() * (bw - 10)); p.r(dx, top + 1, 3, 3, shade(col, 0.08)); }
    if (winCol) {
      for (let wy = top + 8; wy < h - 4; wy += 7)
        for (let wx = x + 3; wx < x + bw - 3; wx += 5)
          if (r() < density) lit.r(wx, wy, 2, 3, r() > 0.3 ? winCol : shade(winCol, -0.2));
    }
    x += bw - 1;
  }
  p.toTexture(scene, key);
  if (winCol) lit.toTexture(scene, key + '_lit');
}
