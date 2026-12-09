/**
 * 캐릭터 외형 설정
 * ------------------------------------------------------------------
 * 실제 세은·혜지의 사진을 참고해 여기 값만 바꾸면 게임 속 스프라이트가 다시 그려집니다.
 * (모든 프레임은 src/art/characterArt.ts 가 이 설정으로 자동 생성합니다)
 *
 * ⚠ 현재 외형은 임시(placeholder)입니다. 실제 헤어스타일·의상과 다를 수 있어요.
 *
 * hair.style : 'long' | 'bob' | 'ponytail' | 'bun' | 'short'
 * top.type   : 'coat' (무릎까지 오는 코트) | 'cardigan' | 'dress' | 'jacket'
 * bottom.type: 'skirt' | 'pants' | 'none'(원피스일 때)
 * hat        : 'beret' | 'ribbon' | 'none'
 */
export interface CharacterLook {
  skin: string;
  skinShade: string;
  blush: string;
  eyes: string;
  hair: { style: 'long' | 'bob' | 'ponytail' | 'bun' | 'short'; color: string; shade: string; shine: string };
  top: { type: 'coat' | 'cardigan' | 'dress' | 'jacket'; color: string; shade: string; accent: string };
  inner: string; // 상의 안쪽(셔츠/니트) 색
  bottom: { type: 'skirt' | 'pants' | 'none'; color: string; shade: string };
  legs: string; // 스타킹/다리 색
  shoes: string;
  hat: { type: 'beret' | 'ribbon' | 'none'; color: string };
  bag: { color: string } | null;
  scarf: string | null;
}

export interface CharacterDef {
  id: CharId;
  name: string;
  /** 말풍선 이름표 색 */
  color: string;
  look: CharacterLook;
}

export type CharId = 'seeun' | 'hyeji';

export const CHARACTERS: Record<CharId, CharacterDef> = {
  seeun: {
    id: 'seeun',
    name: '세은',
    color: '#d9798b',
    look: {
      skin: '#f7d8c0',
      skinShade: '#e9b9a0',
      blush: '#f2a0a0',
      eyes: '#2b1d1a',
      hair: { style: 'long', color: '#3d2722', shade: '#28191a', shine: '#6a4337' },
      top: { type: 'coat', color: '#d9c19a', shade: '#b79c74', accent: '#8a6b4b' },
      inner: '#f3e6cc',
      bottom: { type: 'skirt', color: '#2f3856', shade: '#222943' },
      legs: '#3a3036',
      shoes: '#5a3527',
      hat: { type: 'beret', color: '#b84a46' },
      bag: { color: '#7a5238' },
      scarf: null,
    },
  },
  hyeji: {
    id: 'hyeji',
    name: '혜지',
    color: '#6f8fbf',
    look: {
      skin: '#f8dcc6',
      skinShade: '#ebbea6',
      blush: '#f3a7a2',
      eyes: '#2b1d1a',
      hair: { style: 'bob', color: '#4a2f26', shade: '#33201b', shine: '#7a5040' },
      top: { type: 'cardigan', color: '#e39aa6', shade: '#c27585', accent: '#f6d8dc' },
      inner: '#fff8ec',
      bottom: { type: 'pants', color: '#e8dcc3', shade: '#c9b993' },
      legs: '#e8dcc3',
      shoes: '#3b2a26',
      hat: { type: 'none', color: '#000000' },
      bag: null,
      scarf: '#f4d48a',
    },
  },
};

export const otherChar = (id: CharId): CharId => (id === 'seeun' ? 'hyeji' : 'seeun');
