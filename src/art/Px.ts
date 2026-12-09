import Phaser from 'phaser';
import { hexToRgb } from '../core/util';

/** 픽셀 단위로 그림을 그리는 작은 캔버스 도구. 모든 게임 그래픽은 이걸로 직접 그립니다. */
export class Px {
  c: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  constructor(public w: number, public h: number) {
    this.c = document.createElement('canvas');
    this.c.width = w;
    this.c.height = h;
    this.g = this.c.getContext('2d', { willReadFrequently: true })!;
    this.g.imageSmoothingEnabled = false;
  }

  r(x: number, y: number, w: number, h: number, col: string | null | undefined) {
    if (!col || w <= 0 || h <= 0) return;
    this.g.fillStyle = col;
    this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  p(x: number, y: number, col: string | null | undefined) {
    this.r(x, y, 1, 1, col);
  }
  alpha(a: number, fn: () => void) {
    const o = this.g.globalAlpha;
    this.g.globalAlpha = a;
    fn();
    this.g.globalAlpha = o;
  }
  hline(x0: number, x1: number, y: number, col: string) {
    if (x1 < x0) [x0, x1] = [x1, x0];
    this.r(x0, y, x1 - x0 + 1, 1, col);
  }
  vline(x: number, y0: number, y1: number, col: string) {
    if (y1 < y0) [y0, y1] = [y1, y0];
    this.r(x, y0, 1, y1 - y0 + 1, col);
  }
  line(x0: number, y0: number, x1: number, y1: number, col: string) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.p(x0, y0, col);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  disc(cx: number, cy: number, r: number, col: string) {
    for (let y = -r; y <= r; y++) {
      const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.8));
      this.r(cx - w, cy + y, w * 2 + 1, 1, col);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, col: string) {
    for (let y = -ry; y <= ry; y++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
      this.r(cx - w, cy + y, w * 2 + 1, 1, col);
    }
  }
  /** 2색 디더링 사각형 (픽셀 아트식 그라데이션 표현) */
  dither(x: number, y: number, w: number, h: number, col: string, density = 0.5, seed = 0) {
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const t = bayer[((j + y + seed) & 3) * 4 + ((i + x) & 3)] / 16;
        if (t < density) this.p(x + i, y + j, col);
      }
  }
  /** 세로 그라데이션을 밴드 + 디더링으로 */
  vgrad(x: number, y: number, w: number, h: number, stops: string[]) {
    const n = stops.length - 1;
    for (let j = 0; j < h; j++) {
      const t = (j / Math.max(1, h - 1)) * n;
      const i = Math.min(n - 1, Math.floor(t));
      const f = t - i;
      this.r(x, y + j, w, 1, stops[i]);
      if (f > 0.05) this.dither(x, y + j, w, 1, stops[i + 1], f, 0);
    }
  }

  /** 투명 픽셀 중 불투명 픽셀과 맞닿은 곳에 외곽선을 칠한다 */
  outline(col: string, x = 0, y = 0, w = this.w, h = this.h, diagonal = false) {
    const img = this.g.getImageData(x, y, w, h);
    const d = img.data;
    const [R, G, B] = hexToRgb(col);
    const solid = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 40;
    const marks: number[] = [];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        if (solid(i, j)) continue;
        if (solid(i - 1, j) || solid(i + 1, j) || solid(i, j - 1) || solid(i, j + 1) ||
          (diagonal && (solid(i - 1, j - 1) || solid(i + 1, j - 1) || solid(i - 1, j + 1) || solid(i + 1, j + 1))))
          marks.push((j * w + i) * 4);
      }
    for (const m of marks) { d[m] = R; d[m + 1] = G; d[m + 2] = B; d[m + 3] = 255; }
    this.g.putImageData(img, x, y);
  }

  /** 다른 Px를 이 위에 복사 */
  draw(src: Px | HTMLCanvasElement, x: number, y: number, flip = false) {
    const c = src instanceof Px ? src.c : src;
    if (flip) {
      this.g.save();
      this.g.translate(x + c.width, y);
      this.g.scale(-1, 1);
      this.g.drawImage(c, 0, 0);
      this.g.restore();
    } else this.g.drawImage(c, Math.round(x), Math.round(y));
  }

  /** Phaser 텍스처로 등록 (frames: 가로 프레임 폭/높이 지정 시 숫자 프레임 생성) */
  toTexture(scene: Phaser.Scene, key: string, frameW?: number, frameH?: number) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const tex = scene.textures.addCanvas(key, this.c)!;
    if (frameW && frameH) {
      const cols = Math.floor(this.w / frameW);
      const rows = Math.floor(this.h / frameH);
      let n = 0;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) tex.add(n++, 0, i * frameW, j * frameH, frameW, frameH);
    }
    return tex;
  }
}

/** 공용 팔레트 — 필름 카메라 색감 (크림, 빈티지 브라운, 노을 주황, 로즈핑크, 딥네이비) */
export const P = {
  ink: '#2a1d23',
  inkSoft: '#43303a',
  white: '#fff8ec',
  cream: '#f3e6cc',
  cream2: '#e8d6b4',
  cream3: '#d4bd96',
  stone: '#bea783',
  stone2: '#a08a6a',
  stoneDark: '#7c6a54',
  brown: '#7a5238',
  brownDark: '#4f3427',
  brownLight: '#a8764e',
  wood: '#8c5a3a',
  woodDark: '#5e3a28',
  orange: '#e8955a',
  sunset: '#f2b279',
  rose: '#d9798b',
  roseLight: '#eda7b1',
  roseDark: '#a8566a',
  navy: '#22304f',
  navyDeep: '#151d33',
  navyLight: '#3a4d73',
  zinc: '#717f98',
  zincDark: '#4e586f',
  zincLight: '#98a5ba',
  green: '#6f8f5a',
  greenDark: '#4a6640',
  greenDeep: '#30472f',
  greenLight: '#9bb57a',
  iron: '#2e3532',
  ironLight: '#4b5650',
  gold: '#f4d48a',
  goldDeep: '#d9a94f',
  lamp: '#ffdca0',
  warm: '#ffcf7a',
  red: '#b84a46',
  redDark: '#843436',
  glass: '#2b3a55',
  glassLight: '#4b6185',
  terracotta: '#c0704e',
};
