/** 화면 크기: 게임 캔버스는 640x360, 월드는 카메라 줌 2배(=320x180 픽셀 아트)로 그립니다. */
export const GAME_W = 640;
export const GAME_H = 360;
export const ZOOM = 2;
export const VIEW_W = GAME_W / ZOOM;
export const VIEW_H = GAME_H / ZOOM;

export const FONT = 'Galmuri11';
export const FONT_BOLD = 'Galmuri11Bold';
export const FONT_SMALL = 'Galmuri9';

/** 깊이(레이어) 규칙 */
export const D = {
  SKY: 0,
  FAR: 10,
  BACK: 20,
  GROUND: 30,
  ACTORS: 100, // + y 좌표로 정렬
  FRONT: 5000,
  LIGHTS: 8000,
  WEATHER: 8500,
  FX: 9000,
};

export const UI_TEXT = {
  cream: '#f3e6cc',
  ink: '#2a1d23',
  rose: '#d9798b',
  gold: '#f4d48a',
};
