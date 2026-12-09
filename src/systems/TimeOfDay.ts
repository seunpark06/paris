import { mixHex, hexToNum } from '../core/util';

/**
 * 시간대: t = 0 아침, 1 낮, 2 노을, 3 밤 (연속값)
 * 각 시간대의 하늘 색, 월드 틴트(곱하기), 밤 정도(조명 세기)를 계산한다.
 */
export type TodName = 'morning' | 'day' | 'sunset' | 'night';
export const TOD_VALUE: Record<TodName, number> = { morning: 0.2, day: 1, sunset: 2, night: 3 };
export const TOD_LABEL: Record<TodName, string> = { morning: '아침', day: '낮', sunset: '노을', night: '밤' };

const SKY: [string, string, string][] = [
  ['#9ec3e0', '#f4d6c0', '#fbe8d0'], // 아침
  ['#7fb2e0', '#b8d8ee', '#e8f0ea'], // 낮
  ['#4a4e8a', '#d9798b', '#f2b279'], // 노을
  ['#0e1430', '#1c2650', '#34406e'], // 밤
];
const TINT = ['#f6e6d6', '#ffffff', '#f6c4a4', '#6a72a8'];

function sample<T>(arr: T[], t: number, mix: (a: T, b: T, f: number) => T) {
  const tt = Math.max(0, Math.min(3, t));
  const i = Math.min(2, Math.floor(tt));
  return mix(arr[i], arr[i + 1], tt - i);
}

export class TimeOfDay {
  t = 1;
  constructor(t = 1) { this.t = t; }
  sky(): [string, string, string] {
    return sample(SKY, this.t, (a, b, f) => [mixHex(a[0], b[0], f), mixHex(a[1], b[1], f), mixHex(a[2], b[2], f)] as [string, string, string]);
  }
  tintHex() { return sample(TINT, this.t, (a, b, f) => mixHex(a, b, f)); }
  tint() { return hexToNum(this.tintHex()); }
  /** 0(낮) ~ 1(완전한 밤) — 가로등, 창문 불빛 세기 */
  night() {
    if (this.t <= 1.9) return 0;
    if (this.t >= 2.9) return 1;
    return (this.t - 1.9) / 1.0;
  }
  /** 별 보이는 정도 */
  stars() { return Math.max(0, (this.t - 2.4) / 0.6); }
}
