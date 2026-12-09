import Phaser from 'phaser';
import { Px } from './Px';
import { rng } from '../core/util';

/**
 * 에펠탑 생성기 — 격자(래티스) 구조를 픽셀 단위로 계산해서 그린다.
 * key       : 낮의 철골 (시간대 틴트를 받음)
 * key_lit   : 밤의 금빛 조명 레이어
 * 반환값    : 반짝임(스파클)이 일어날 좌표 목록
 */
export function buildEiffel(scene: Phaser.Scene, key: string, H: number, seed = 1) {
  const s = H / 300;
  const hw = (h: number) => {
    const base = 3 * s + 59 * s * Math.exp(-h / (70 * s));
    return h > H * 0.86 ? Math.max(1, base * (1 - (h - H * 0.86) / (H * 0.14)) * 0.9) : base;
  };
  const W = Math.ceil(hw(0) * 2 + 10);
  const cx = W / 2;
  const p = new Px(W, H + 2);
  const lit = new Px(W, H + 2);
  const p1 = H * 0.175, p2 = H * 0.35, p3 = H * 0.8;
  const legW0 = hw(0) * 0.36;
  const legW1 = hw(p1) * 0.42;
  const k = Math.max(3, Math.round(6 * s));
  const dense = s < 0.45;

  const beam = '#5e4033', lat = '#7a5642', hi = '#9c7259';
  const litBeam = '#ffcf6e', litLat = '#f5b04f', litHi = '#ffe6a6';
  const sparks: [number, number][] = [];
  const r = rng(seed);

  for (let y = 0; y <= H; y++) {
    const h = H - y;
    if (h > H * 0.985) continue;
    const w = hw(h);
    let inner = -1;
    if (h < p1) inner = (hw(0) - legW0) * Math.sqrt(Math.max(0, 1 - Math.pow(h / (p1 * 0.92), 2)));
    else if (h < p2) inner = Math.max(-1, (w - legW1) * Math.pow(1 - (h - p1) / (p2 - p1), 0.9) - 0.5);
    for (let x = Math.floor(cx - w); x <= Math.ceil(cx + w); x++) {
      const dx = Math.abs(x + 0.5 - cx);
      if (dx > w) continue;
      if (inner > 0 && dx < inner) continue;
      const edgeOuter = w - dx < 1.6 * Math.max(1, s * 1.2);
      const edgeInner = inner > 0 && dx - inner < 1.4 * Math.max(1, s);
      const onLat = ((x + y) % k === 0) || (((x - y) % k) + k) % k === 0;
      const horiz = (y % (k * 2)) === 0;
      let col: string | null = null, lc: string | null = null;
      if (edgeOuter || edgeInner) { col = x < cx ? hi : beam; lc = x < cx ? litHi : litBeam; }
      else if (onLat || horiz) { col = lat; lc = litLat; }
      else if (dense || r() < 0.08) { col = beam; lc = litLat; }
      if (col) {
        p.p(x, y, col);
        if (lc) lit.p(x, y, lc);
        if (onLat && r() < 0.06 * (1 / Math.max(0.6, s))) sparks.push([x, y]);
      }
    }
  }
  // 전망대 플랫폼
  const platform = (h: number, th: number, extra: number) => {
    const y = Math.round(H - h);
    const w = hw(h) + extra;
    p.r(cx - w, y - th, w * 2, th, '#4f362b');
    p.r(cx - w, y - th, w * 2, 1, hi);
    lit.r(cx - w, y - th, w * 2, th, '#f0a848');
    lit.r(cx - w, y - th, w * 2, 1, litHi);
    for (let x = Math.floor(cx - w); x < cx + w; x += Math.max(2, Math.round(3 * s))) {
      p.p(x, y - th - 1, beam);
      lit.p(x, y - th - 1, litBeam);
    }
    // 아래쪽 아치 장식
    for (let x = Math.floor(cx - w + 1); x < cx + w - 1; x += Math.max(3, Math.round(4 * s))) {
      p.p(x, y, beam); lit.p(x, y, litLat);
    }
  };
  platform(p1, Math.max(2, Math.round(7 * s)), 3 * s);
  platform(p2, Math.max(2, Math.round(5 * s)), 2 * s);
  platform(p3, Math.max(1, Math.round(4 * s)), 2 * s);
  // 꼭대기 첨탑
  const topY = Math.round(H - H * 0.985);
  const spireBase = Math.round(H - p3 - 4 * s);
  p.r(cx - 1 * s - 0.5, spireBase - 8 * s, 2 * s + 1, 8 * s, beam);
  lit.r(cx - 1 * s - 0.5, spireBase - 8 * s, 2 * s + 1, 8 * s, litBeam);
  p.r(Math.floor(cx), topY - 2, 1, spireBase - topY, beam);
  lit.r(Math.floor(cx), topY - 2, 1, spireBase - topY, litHi);

  p.toTexture(scene, key);
  lit.toTexture(scene, key + '_lit');
  return { w: W, h: H + 2, sparks, beaconY: topY + 4 * s };
}
