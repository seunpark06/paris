/**
 * 추억 수집 아이템
 * memory 문구는 임시입니다. 실제 기억에 맞게 자유롭게 고쳐 주세요.
 * icon 은 src/art/itemArt.ts 에서 그리는 픽셀 아이콘 이름입니다.
 */
export interface ItemDef {
  id: string;
  name: string;
  icon: string;
  chapter: string;
  memory: string;
}

export const ITEMS: ItemDef[] = [
  { id: 'ticket', name: '파리행 비행기 티켓', icon: 'ticket', chapter: 'ch1',
    memory: '구겨지지 않게 여권 사이에 끼워 두었던 티켓. 출발 시간을 몇 번이고 다시 확인했다. (임시 문구)' },
  { id: 'mini-eiffel', name: '작은 에펠탑 기념품', icon: 'eiffel', chapter: 'ch2',
    memory: '손바닥만 한 금빛 에펠탑. 진짜보다 작지만, 그날의 반짝임은 그대로 들어 있다. (임시 문구)' },
  { id: 'postcard', name: '파리 전망 엽서', icon: 'postcard', chapter: 'ch3',
    memory: '지붕들이 끝없이 이어지던 풍경. 아무 말 없이 오래 바라봤던 시간. (임시 문구)' },
  { id: 'melody', name: '몽마르트르의 멜로디', icon: 'melody', chapter: 'ch4',
    memory: '언덕 위에서 들었던 기타 소리. 제목은 몰라도 멜로디는 아직 기억난다. (임시 문구)' },
  { id: 'candle', name: '소원의 촛불', icon: 'candle', chapter: 'ch5',
    memory: '작은 불꽃 하나에 마음을 담아 두었다. 무슨 소원이었는지는 우리만 안다. (임시 문구)' },
  { id: 'croissant', name: '크루아상', icon: 'croissant', chapter: 'ch6',
    memory: '바삭하게 부서지던 결. 커피 한 잔과 함께라면 아침이 완벽했다. (임시 문구)' },
  { id: 'metro-ticket', name: '지하철 티켓', icon: 'metro', chapter: 'ch6',
    memory: '작고 하얀 종이 티켓. 개찰구 앞에서 잠깐 헤맸던 것도 추억. (임시 문구)' },
  { id: 'receipt', name: '여행 영수증', icon: 'receipt', chapter: 'ch6',
    memory: '길을 잃었다가 우연히 들어간 가게의 영수증. 잃어버린 길 끝에 좋은 곳이 있었다. (임시 문구)' },
  { id: 'photo', name: '우리의 사진', icon: 'photo', chapter: 'ch2',
    memory: '처음으로 함께 찍은 파리의 사진. (사진을 찍으면 앨범에 남아요)' },
  { id: 'hidden-letter', name: '숨겨진 편지', icon: 'letter', chapter: 'final',
    memory: '숙소 베개 밑에 숨겨 두었던 편지. (src/data/letters.ts 에서 내용을 바꿀 수 있어요)' },
];

export const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
