/**
 * 두 사람만 아는 이스터에그
 * ------------------------------------------------------------------
 * scene 의 (x, y) 근처에서 상호작용하면 대사가 나오고, item/flag 를 줄 수 있습니다.
 * 원하는 만큼 추가하세요. 아래 예시는 임시입니다.
 */
import type { Line } from './dialogues';

export interface SecretDef {
  id: string;
  scene: string;
  x: number;
  y: number;
  label: string;
  lines: Line[];
  item?: string;
  flag?: string;
}

export const SECRETS: SecretDef[] = [
  {
    id: 'bench-initials', scene: 'Eiffel', x: 470, y: 160, label: '벤치 모서리',
    lines: [
      { who: 'narration', text: '벤치 모서리에 누군가 작게 새겨 둔 글자가 있다.' },
      { who: 'hyeji', text: '(여기에 두 사람만 아는 이야기를 적어 주세요.)' },
    ],
    flag: 'secret-bench',
  },
  {
    id: 'montmartre-cat', scene: 'Montmartre', x: 372, y: 242, label: '고양이',
    lines: [
      { who: 'narration', text: '계단 위 고양이가 꼬리를 살랑 흔든다.' },
      { who: 'seeun', text: '안녕, 파리 고양이.' },
      { who: 'hyeji', text: '얘도 노래 들으러 온 건가 봐.' },
    ],
    flag: 'secret-cat',
  },
];
