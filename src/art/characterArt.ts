import Phaser from 'phaser';
import { Px, P } from './Px';
import type { CharacterLook } from '../data/characters';
import { shade } from '../core/util';

/**
 * 캐릭터 스프라이트 시트 생성기
 * 프레임 24x32, 9열 x 3행
 *   열: 0~3 걷기, 4 눈 깜빡임, 5 앉기, 6 사진 찍기, 7~8 손 흔들기
 *   행: 0 아래(정면), 1 위(뒷모습), 2 옆(오른쪽; 왼쪽은 좌우반전)
 */
export const FW = 24;
export const FH = 32;
export const COLS = 9;
export const DIR_ROW = { down: 0, up: 1, side: 2 } as const;
export const POSE_COL = { walk0: 0, walk1: 1, walk2: 2, walk3: 3, blink: 4, sit: 5, photo: 6, wave0: 7, wave1: 8 } as const;

type Dir = 'down' | 'up' | 'side';

const OUTLINE = '#2a1d23';
const EYE_HI = '#fff8ec';
const MOUTH = '#c2706a';
const CAMERA = '#3a3434';

function figure(p: Px, ox: number, oy: number, L: CharacterLook, dir: Dir, col: number) {
  const R = (x: number, y: number, w: number, h: number, c: string | null | undefined) => p.r(ox + x, oy + y, w, h, c);
  const walkF = col <= 3 ? col : 0;
  const sitting = col === 5;
  const photo = col === 6;
  const wave = col === 7 || col === 8;
  const blink = col === 4;
  let b = walkF === 1 || walkF === 3 ? -1 : 0;
  if (sitting) b = 3;

  const hair = L.hair.color, hairS = L.hair.shade, hairHi = L.hair.shine;
  const top = L.top.color, topS = L.top.shade, acc = L.top.accent;
  const skin = L.skin, skinS = L.skinShade;
  const pants = L.bottom.type === 'pants';
  const legCol = pants ? L.bottom.color : L.legs;
  const legShade = pants ? L.bottom.shade : shade(L.legs, -0.2);

  // ───────────── 정면 ─────────────
  if (dir === 'down') {
    // 뒷머리
    if (L.hair.style === 'long') { R(5, 8 + b, 14, 12, hairS); R(6, 20 + b, 12, 1, hairS); }
    if (L.hair.style === 'bob') R(5, 7 + b, 14, 8, hairS);
    if (L.hair.style === 'ponytail') R(17, 9 + b, 2, 8, hairS);
    if (L.hair.style === 'bun') { R(9, 0 + b, 6, 4, hair); R(10, 0 + b, 2, 1, hairHi); }

    // 다리 & 신발
    if (!sitting) {
      const lTop = walkF === 0 ? 28 : 29;
      const rTop = walkF === 2 ? 28 : 29;
      R(9, 25 + b, 2, lTop - (25 + b), legCol);
      R(13, 25 + b, 2, rTop - (25 + b), legCol);
      R(10, 25 + b, 1, lTop - (25 + b), legShade);
      R(14, 25 + b, 1, rTop - (25 + b), legShade);
      R(8, lTop, 3, 2, L.shoes);
      R(13, rTop, 3, 2, L.shoes);
      R(8, lTop, 1, 1, shade(L.shoes, 0.25));
      R(13, rTop, 1, 1, shade(L.shoes, 0.25));
    } else {
      R(9, 27, 2, 2, legCol);
      R(13, 27, 2, 2, legCol);
      R(8, 29, 3, 2, L.shoes);
      R(13, 29, 3, 2, L.shoes);
    }

    // 하의
    if (L.bottom.type === 'skirt') { R(7, 22 + b, 10, 3, L.bottom.color); R(6, 25 + b, 12, 1, L.bottom.shade); R(15, 22 + b, 2, 3, L.bottom.shade); }
    if (pants) { R(8, 22 + b, 8, 3, L.bottom.color); R(14, 22 + b, 2, 3, L.bottom.shade); }

    // 상의
    if (L.top.type === 'coat') {
      R(7, 16 + b, 10, 10, top);
      R(6, 24 + b, 12, 2, top);
      R(15, 16 + b, 2, 10, topS);
      R(16, 24 + b, 2, 2, topS);
      R(11, 16 + b, 2, 4, L.inner);
      R(10, 16 + b, 1, 3, acc); R(13, 16 + b, 1, 3, acc);
      R(7, 21 + b, 10, 1, acc);
      R(11, 21 + b, 2, 1, P.gold);
      R(10, 23 + b, 1, 1, acc); R(13, 23 + b, 1, 1, acc);
    } else if (L.top.type === 'dress') {
      R(8, 16 + b, 8, 6, top);
      R(7, 22 + b, 10, 3, top);
      R(6, 25 + b, 12, 1, topS);
      R(14, 16 + b, 2, 9, topS);
      R(10, 16 + b, 4, 1, L.inner);
    } else {
      R(8, 16 + b, 8, 7, top);
      R(14, 16 + b, 2, 7, topS);
      R(11, 16 + b, 2, 7, L.inner);
      R(8, 22 + b, 8, 1, topS);
      R(10, 18 + b, 1, 1, acc); R(10, 20 + b, 1, 1, acc);
      if (L.top.type === 'jacket') { R(10, 16 + b, 1, 4, acc); R(13, 16 + b, 1, 4, acc); }
    }

    // 가방 끈
    if (L.bag) {
      for (let i = 0; i < 7; i++) R(15 - i, 16 + b + i, 1, 1, shade(L.bag.color, -0.25));
      if (!photo) { R(5, 22 + b, 3, 3, L.bag.color); R(5, 22 + b, 3, 1, shade(L.bag.color, 0.2)); }
    }

    // 팔
    if (photo) {
      R(6, 16 + b, 2, 3, top); R(16, 16 + b, 2, 3, topS);
      R(7, 13 + b, 1, 3, top); R(16, 13 + b, 1, 3, topS);
    } else {
      const ld = walkF === 0 ? 1 : walkF === 2 ? -1 : 0;
      const rd = -ld;
      const armLen = sitting ? 5 : 6;
      R(6, 17 + b, 2, armLen + ld, top);
      R(6, 17 + b, 1, armLen + ld, topS);
      R(6, 17 + b + armLen + ld, 2, 1, skin);
      if (!wave) {
        R(16, 17 + b, 2, armLen + rd, topS);
        R(16, 17 + b + armLen + rd, 2, 1, skin);
      }
    }

    // 스카프
    if (L.scarf) { R(8, 15 + b, 8, 2, L.scarf); R(13, 17 + b, 2, 3, L.scarf); R(8, 16 + b, 8, 1, shade(L.scarf, -0.15)); }

    // 목 & 얼굴
    R(10, 15 + b, 4, 1, skinS);
    R(7, 7 + b, 10, 7, skin);
    R(8, 14 + b, 8, 1, skin);
    R(7, 13 + b, 1, 1, skinS); R(16, 13 + b, 1, 1, skinS);
    // 머리
    R(8, 3 + b, 8, 1, hair);
    R(6, 4 + b, 12, 3, hair);
    R(7, 7 + b, 10, 1, hair);
    R(7, 8 + b, 2, 1, hair); R(10, 8 + b, 3, 1, hair); R(14, 8 + b, 3, 1, hair);
    R(7, 9 + b, 1, 1, hair); R(16, 9 + b, 1, 1, hair);
    R(8, 4 + b, 3, 1, hairHi); R(11, 5 + b, 1, 1, hairHi);
    R(6, 7 + b, 1, 7, hair); R(17, 7 + b, 1, 7, hair);
    if (L.hair.style === 'long') { R(5, 10 + b, 2, 9, hair); R(17, 10 + b, 2, 9, hair); R(5, 18 + b, 1, 1, hairS); R(18, 18 + b, 1, 1, hairS); }
    if (L.hair.style === 'bob') { R(5, 9 + b, 2, 6, hair); R(17, 9 + b, 2, 6, hair); R(5, 14 + b, 2, 1, hairS); R(17, 14 + b, 2, 1, hairS); }
    if (L.hair.style === 'short') { R(6, 7 + b, 1, 4, hair); R(17, 7 + b, 1, 4, hair); }

    // 눈 · 볼 · 입
    if (blink) { R(9, 11 + b, 2, 1, L.eyes); R(13, 11 + b, 2, 1, L.eyes); }
    else if (!photo) {
      R(9, 10 + b, 2, 2, L.eyes); R(13, 10 + b, 2, 2, L.eyes);
      R(10, 10 + b, 1, 1, EYE_HI); R(14, 10 + b, 1, 1, EYE_HI);
    }
    R(8, 12 + b, 1, 1, L.blush); R(15, 12 + b, 1, 1, L.blush);
    R(11, 13 + b, 2, 1, wave ? '#a85a58' : MOUTH);

    // 모자
    if (L.hat.type === 'beret') {
      R(6, 2 + b, 12, 2, L.hat.color); R(5, 3 + b, 13, 1, L.hat.color);
      R(8, 2 + b, 4, 1, shade(L.hat.color, 0.2)); R(14, 3 + b, 4, 1, shade(L.hat.color, -0.2));
      R(12, 1 + b, 1, 1, shade(L.hat.color, -0.3));
    }
    if (L.hat.type === 'ribbon') { R(15, 3 + b, 4, 2, L.hat.color); R(16, 3 + b, 2, 2, shade(L.hat.color, -0.2)); }

    // 사진: 카메라
    if (photo) {
      R(8, 9 + b, 8, 5, CAMERA); R(9, 8 + b, 3, 1, CAMERA);
      R(10, 10 + b, 4, 3, '#59606e'); R(11, 11 + b, 2, 1, '#a9c0d8');
      R(14, 9 + b, 1, 1, '#d8d0c0');
      R(7, 11 + b, 1, 2, skin); R(16, 11 + b, 1, 2, skin);
    }
    // 손 흔들기
    if (wave) {
      const wx = col === 7 ? 0 : 1;
      R(16, 16 + b, 2, 2, topS);
      R(17 + wx, 10 + b, 2, 6, top);
      R(18 + wx, 10 + b, 1, 6, topS);
      R(17 + wx, 8 + b, 2, 2, skin);
      R(17 + wx + (wx ? 1 : -1), 8 + b, 1, 1, skin);
    }
    return;
  }

  // ───────────── 뒷모습 ─────────────
  if (dir === 'up') {
    if (!sitting) {
      const lTop = walkF === 0 ? 28 : 29;
      const rTop = walkF === 2 ? 28 : 29;
      R(9, 25 + b, 2, lTop - (25 + b), legCol);
      R(13, 25 + b, 2, rTop - (25 + b), legCol);
      R(9, 25 + b, 1, lTop - (25 + b), legShade);
      R(13, 25 + b, 1, rTop - (25 + b), legShade);
      R(8, lTop, 3, 2, L.shoes);
      R(13, rTop, 3, 2, L.shoes);
    }
    if (L.bottom.type === 'skirt') { R(7, 22 + b, 10, 3, L.bottom.color); R(6, 25 + b, 12, 1, L.bottom.shade); }
    if (pants) R(8, 22 + b, 8, 3, L.bottom.color);
    if (L.top.type === 'coat') {
      R(7, 16 + b, 10, 10, top); R(6, 24 + b, 12, 2, top);
      R(7, 16 + b, 2, 10, topS); R(11, 22 + b, 1, 4, topS);
      R(7, 21 + b, 10, 1, acc);
    } else if (L.top.type === 'dress') {
      R(8, 16 + b, 8, 6, top); R(7, 22 + b, 10, 3, top); R(6, 25 + b, 12, 1, topS);
    } else {
      R(8, 16 + b, 8, 7, top); R(8, 16 + b, 2, 7, topS); R(8, 22 + b, 8, 1, topS);
    }
    if (L.bag) { for (let i = 0; i < 7; i++) R(8 + i, 16 + b + i, 1, 1, shade(L.bag.color, -0.25)); R(16, 22 + b, 3, 3, L.bag.color); }
    if (photo || wave) {
      R(5, 9 + b, 2, 8, top); R(17, 9 + b, 2, 8, topS);
      R(5, 8 + b, 2, 1, skin); R(17, 8 + b, 2, 1, skin);
      if (wave) { const wx = col === 7 ? 0 : 1; R(17 + wx, 6 + b, 2, 2, skin); }
    } else {
      const ld = walkF === 0 ? -1 : walkF === 2 ? 1 : 0;
      const armLen = sitting ? 5 : 6;
      R(6, 17 + b, 2, armLen + ld, topS);
      R(16, 17 + b, 2, armLen - ld, top);
      R(6, 17 + b + armLen + ld, 2, 1, skin);
      R(16, 17 + b + armLen - ld, 2, 1, skin);
    }
    if (L.scarf) R(8, 15 + b, 8, 2, L.scarf);
    // 머리 (뒤)
    R(8, 3 + b, 8, 1, hair);
    R(6, 4 + b, 12, 11, hair);
    R(7, 13 + b, 10, 2, hairS);
    R(9, 4 + b, 4, 1, hairHi); R(8, 5 + b, 2, 1, hairHi);
    if (L.hair.style === 'long') { R(6, 15 + b, 12, 5, hair); R(7, 19 + b, 10, 2, hairS); R(11, 8 + b, 1, 12, hairS); }
    if (L.hair.style === 'bob') { R(5, 8 + b, 14, 7, hair); R(5, 14 + b, 14, 1, hairS); }
    if (L.hair.style === 'ponytail') { R(10, 10 + b, 4, 2, P.rose); R(10, 12 + b, 4, 8, hair); R(11, 19 + b, 2, 1, hairS); }
    if (L.hair.style === 'bun') { R(9, 0 + b, 6, 4, hair); R(9, 4 + b, 6, 1, P.rose); }
    if (L.hat.type === 'beret') { R(6, 2 + b, 12, 2, L.hat.color); R(5, 3 + b, 14, 1, shade(L.hat.color, -0.15)); R(12, 1 + b, 1, 1, shade(L.hat.color, -0.3)); }
    if (L.hat.type === 'ribbon') R(6, 3 + b, 4, 2, L.hat.color);
    return;
  }

  // ───────────── 옆모습 (오른쪽) ─────────────
  // 뒷머리
  if (L.hair.style === 'long') { R(5, 7 + b, 5, 13, hairS); R(6, 19 + b, 3, 1, hairS); }
  if (L.hair.style === 'bob') R(5, 7 + b, 6, 8, hairS);
  if (L.hair.style === 'ponytail') { const sw = walkF === 1 ? -1 : walkF === 3 ? 1 : 0; R(4 + sw, 8 + b, 3, 9, hair); R(4 + sw, 16 + b, 2, 1, hairS); }
  if (L.hair.style === 'bun') R(4, 4 + b, 4, 4, hair);

  // 다리
  if (sitting) {
    R(11, 25, 6, 2, legCol); R(16, 27, 2, 2, legCol);
    R(16, 29, 3, 2, L.shoes);
  } else {
    const far = legShade;
    let nearX = 11, farX = 11, nearShoeX = 11, farShoeX = 10;
    if (walkF === 0) { nearX = 13; farX = 9; nearShoeX = 13; farShoeX = 8; }
    if (walkF === 2) { nearX = 9; farX = 13; nearShoeX = 8; farShoeX = 13; }
    if (walkF === 1 || walkF === 3) { nearX = 11; farX = 10; nearShoeX = 11; farShoeX = 10; }
    R(farX, 25 + b, 2, 29 - (25 + b), far);
    R(farShoeX, 29, 3, 2, shade(L.shoes, -0.2));
    R(nearX, 25 + b, 2, 29 - (25 + b), legCol);
    R(nearShoeX, 29, 3, 2, L.shoes);
    R(nearShoeX + 2, 29, 1, 1, shade(L.shoes, 0.25));
  }
  if (L.bottom.type === 'skirt') { R(8, 22 + b, 8, 3, L.bottom.color); R(7, 25 + b, 10, 1, L.bottom.shade); }
  if (pants) R(9, 22 + b, 6, 3, L.bottom.color);
  if (L.top.type === 'coat') {
    R(8, 16 + b, 7, 10, top); R(7, 24 + b, 9, 2, top);
    R(8, 16 + b, 2, 10, topS); R(14, 16 + b, 1, 5, L.inner);
    R(8, 21 + b, 7, 1, acc);
  } else if (L.top.type === 'dress') {
    R(9, 16 + b, 6, 6, top); R(8, 22 + b, 8, 3, top); R(7, 25 + b, 10, 1, topS);
  } else {
    R(9, 16 + b, 6, 7, top); R(9, 16 + b, 1, 7, topS); R(9, 22 + b, 6, 1, topS); R(14, 17 + b, 1, 5, L.inner);
  }
  if (L.bag) { R(7, 21 + b, 3, 4, L.bag.color); R(7, 21 + b, 3, 1, shade(L.bag.color, 0.2)); }
  if (L.scarf) { R(9, 15 + b, 7, 2, L.scarf); R(8, 17 + b, 2, 3, L.scarf); }

  // 팔
  if (photo) {
    R(12, 16 + b, 2, 3, top); R(13, 13 + b, 3, 3, top); R(16, 12 + b, 1, 2, skin);
  } else if (wave) {
    const wx = col === 7 ? 0 : 1;
    R(12 + wx, 9 + b, 2, 8, top); R(12 + wx, 7 + b, 2, 2, skin);
  } else {
    if (walkF === 0) { R(10, 17 + b, 2, 3, topS); R(9, 20 + b, 2, 3, top); R(9, 23 + b, 2, 1, skin); }
    else if (walkF === 2) { R(12, 17 + b, 2, 3, top); R(13, 20 + b, 2, 3, top); R(14, 23 + b, 2, 1, skin); }
    else { R(11, 17 + b, 2, sitting ? 5 : 6, top); R(11, 17 + b, 1, sitting ? 5 : 6, topS); R(11, (sitting ? 22 : 23) + b, 2, 1, skin); }
  }

  // 머리
  R(12, 15 + b, 3, 1, skinS);
  R(11, 7 + b, 6, 7, skin);
  R(11, 14 + b, 5, 1, skin);
  R(17, 10 + b, 1, 2, skin);
  R(8, 3 + b, 8, 1, hair);
  R(7, 4 + b, 10, 3, hair);
  R(6, 6 + b, 6, 8, hair);
  R(12, 7 + b, 5, 1, hair); R(16, 8 + b, 1, 1, hair); R(13, 8 + b, 2, 1, hair);
  R(9, 4 + b, 4, 1, hairHi); R(7, 7 + b, 2, 1, hairHi);
  R(11, 11 + b, 1, 2, skinS);
  if (L.hair.style === 'long') R(8, 13 + b, 3, 6, hair);
  if (L.hair.style === 'bob') R(7, 13 + b, 4, 2, hair);
  if (blink) R(14, 11 + b, 2, 1, L.eyes);
  else if (!photo) { R(14, 10 + b, 2, 2, L.eyes); R(15, 10 + b, 1, 1, EYE_HI); }
  R(15, 12 + b, 1, 1, L.blush);
  R(16, 13 + b, 1, 1, MOUTH);
  if (L.hat.type === 'beret') {
    R(7, 2 + b, 11, 2, L.hat.color); R(6, 3 + b, 13, 1, L.hat.color);
    R(9, 2 + b, 4, 1, shade(L.hat.color, 0.2)); R(11, 1 + b, 1, 1, shade(L.hat.color, -0.3));
  }
  if (L.hat.type === 'ribbon') { R(6, 3 + b, 3, 3, L.hat.color); }
  if (photo) { R(16, 9 + b, 5, 4, CAMERA); R(20, 10 + b, 1, 2, '#59606e'); R(17, 8 + b, 2, 1, CAMERA); }
}

/** 설정값으로 9x3 스프라이트 시트를 만든다 */
export function buildCharacterSheet(scene: Phaser.Scene, key: string, look: CharacterLook) {
  const p = new Px(FW * COLS, FH * 3);
  const dirs: Dir[] = ['down', 'up', 'side'];
  dirs.forEach((d, row) => {
    for (let col = 0; col < COLS; col++) {
      const frame = new Px(FW, FH);
      figure(frame, 0, 0, look, d, col);
      frame.outline(OUTLINE);
      p.draw(frame, col * FW, row * FH);
    }
  });
  p.toTexture(scene, key, FW, FH);
}

/** 애니메이션 등록 */
export function registerCharacterAnims(scene: Phaser.Scene, key: string) {
  const A = scene.anims;
  const fr = (row: number, cols: number[]) => cols.map((c) => ({ key, frame: row * COLS + c }));
  (['down', 'up', 'side'] as Dir[]).forEach((d) => {
    const row = DIR_ROW[d];
    const mk = (name: string, frames: { key: string; frame: number }[], rate: number, repeat = -1) => {
      const k = `${key}-${name}-${d}`;
      if (A.exists(k)) A.remove(k);
      A.create({ key: k, frames, frameRate: rate, repeat });
    };
    mk('walk', fr(row, [1, 0, 3, 2]), 7);
    mk('run', fr(row, [1, 0, 3, 2]), 11);
    mk('idle', fr(row, [0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 4]), 4);
    mk('sit', fr(row, [5]), 1);
    mk('photo', fr(row, [6]), 1);
    mk('wave', fr(row, [7, 8]), 5);
  });
}

/** 길거리 사람들(NPC)용 무작위 외형 */
export function randomLook(r: () => number): CharacterLook {
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const skins = [['#f7d8c0', '#e9b9a0'], ['#e8c09a', '#cfa07c'], ['#c99872', '#a87a58'], ['#8f6248', '#754d38'], ['#f3cdb0', '#dcae90']];
  const hairs = [['#3d2722', '#28191a', '#6a4337'], ['#b8864e', '#94683a', '#d9a96a'], ['#1f1a1c', '#121012', '#3b3438'], ['#8a4a2e', '#6a3622', '#b06a44'], ['#cfc7bb', '#a9a196', '#ede7dd'], ['#5a3d2b', '#3f2a1e', '#7d5a44']];
  const tops = [['#2f3856', '#222943'], ['#b84a46', '#843436'], ['#6f8f5a', '#4a6640'], ['#d9c19a', '#b79c74'], ['#44464f', '#2f3037'], ['#e8955a', '#c27040'], ['#7a8fb0', '#58698a'], ['#e0d6c6', '#bfb3a0']];
  const bottoms = [['#2f3856', '#222943'], ['#3a3036', '#2a2228'], ['#8c7a62', '#6c5c48'], ['#c9b993', '#a99a78']];
  const [skin, skinShade] = pick(skins);
  const [hc, hs, hh] = pick(hairs);
  const [tc, ts] = pick(tops);
  const [bc, bs] = pick(bottoms);
  const styles: CharacterLook['hair']['style'][] = ['long', 'bob', 'ponytail', 'bun', 'short', 'short'];
  const ttypes: CharacterLook['top']['type'][] = ['coat', 'cardigan', 'jacket', 'dress'];
  const ttype = pick(ttypes);
  return {
    skin, skinShade, blush: '#e9a29a', eyes: '#2b1d1a',
    hair: { style: pick(styles), color: hc, shade: hs, shine: hh },
    top: { type: ttype, color: tc, shade: ts, accent: shade(tc, -0.35) },
    inner: pick(['#f3e6cc', '#fff8ec', '#d9d2c2', '#2a2a30']),
    bottom: { type: ttype === 'dress' ? 'none' : pick(['skirt', 'pants', 'pants'] as const), color: bc, shade: bs },
    legs: pick(['#3a3036', '#e8c8b0', '#2f3856']),
    shoes: pick(['#3b2a26', '#5a3527', '#1f1c1e', '#8c7a62']),
    hat: r() < 0.25 ? { type: 'beret', color: pick(['#2f3856', '#b84a46', '#3a3036', '#6f8f5a']) } : { type: 'none', color: '#000' },
    bag: r() < 0.4 ? { color: pick(['#7a5238', '#2a2228', '#b84a46']) } : null,
    scarf: r() < 0.3 ? pick(['#f4d48a', '#d9798b', '#98a5ba', '#e8955a']) : null,
  };
}

/** 기타 치는 버스커: 4프레임 (24x32) */
export function buildBuskerSheet(scene: Phaser.Scene, key: string, look: CharacterLook) {
  const p = new Px(FW * 4, FH);
  for (let f = 0; f < 4; f++) {
    const fr = new Px(FW, FH);
    figure(fr, 0, 0, look, 'down', f === 3 ? 4 : 5);
    const R = (x: number, y: number, w: number, h: number, c: string) => fr.r(x, y, w, h, c);
    // 기타 몸통
    R(5, 19, 9, 7, '#c07a3e'); R(6, 18, 6, 1, '#c07a3e'); R(6, 26, 7, 1, '#9a5a2a');
    R(6, 20, 3, 2, '#e3a35e'); R(9, 21, 3, 3, '#3b2418');
    R(13, 20, 8, 2, '#5e3a28'); R(20, 19, 3, 4, '#3b2418');
    for (let s = 0; s < 3; s++) R(12, 20 + s, 9, 1, s === 1 ? '#e9dcc2' : '#5e3a28');
    // 손 (스트럼)
    const sy = f % 2 === 0 ? 20 : 23;
    R(10, sy, 2, 2, look.skin);
    R(17, 19, 2, 2, look.skin);
    fr.outline(OUTLINE);
    p.draw(fr, f * FW, 0);
  }
  p.toTexture(scene, key, FW, FH);
}
