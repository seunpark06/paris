/**
 * 챕터(스토리) 순서
 * 실제 여행 일정에 맞게 순서를 바꾸고 싶다면 이 배열의 순서만 바꾸면 됩니다.
 * scene: 실행할 씬 키, data: 그 씬에 넘길 옵션(mode 등)
 */
export interface ChapterStep {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  scene: string;
  location: string;
  data?: Record<string, unknown>;
  /** 이 단계 시작 시 챕터 카드를 보여줄지 */
  card: boolean;
}

export const STORY: ChapterStep[] = [
  { id: 'ch1', number: 'Chapter 01', title: '파리로 떠나는 날', subtitle: 'The Day We Left', scene: 'Airport', location: 'airport', data: { mode: 'depart' }, card: true },
  { id: 'ch1-flight', number: 'Chapter 01', title: '구름 위에서', subtitle: 'Above the Clouds', scene: 'Flight', location: 'airport', data: { mode: 'depart' }, card: false },
  { id: 'ch2', number: 'Chapter 02', title: '반짝이던 에펠탑', subtitle: 'When the Tower Sparkled', scene: 'Eiffel', location: 'eiffel', card: true },
  { id: 'ch3', number: 'Chapter 03', title: '우리 아래 펼쳐진 파리', subtitle: 'Paris Beneath Us', scene: 'Observatory', location: 'observatory', card: true },
  { id: 'ch4', number: 'Chapter 04', title: '몽마르트르의 노래', subtitle: 'A Song in Montmartre', scene: 'Montmartre', location: 'montmartre', card: true },
  { id: 'ch5', number: 'Chapter 05', title: '우리의 소원', subtitle: 'Our Wishes', scene: 'Cathedral', location: 'cathedral', card: true },
  { id: 'ch6', number: 'Chapter 06', title: '파리에서의 평범한 하루', subtitle: 'An Ordinary Day in Paris', scene: 'Daily', location: 'cafe', card: true },
  { id: 'ch6-night', number: 'Chapter 06', title: '숙소의 밤', subtitle: 'Night at the Hotel', scene: 'Room', location: 'hotel', data: { mode: 'night' }, card: false },
  { id: 'final', number: 'Final Chapter', title: '다시 일상으로', subtitle: 'Back to Everyday', scene: 'Room', location: 'hotel', data: { mode: 'final' }, card: true },
  { id: 'final-airport', number: 'Final Chapter', title: '돌아가는 공항', subtitle: '', scene: 'Airport', location: 'airport', data: { mode: 'return' }, card: false },
  { id: 'final-flight', number: 'Final Chapter', title: '멀어지는 불빛', subtitle: '', scene: 'Flight', location: 'airport', data: { mode: 'return' }, card: false },
  { id: 'ending', number: '', title: '엔딩', subtitle: '', scene: 'Ending', location: 'eiffel', card: false },
];

export const STEP_INDEX: Record<string, number> = Object.fromEntries(STORY.map((s, i) => [s.id, i]));
