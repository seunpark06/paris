/**
 * 추억 앨범 — 실제 여행 사진/영상 연결
 * ------------------------------------------------------------------
 * 1) 사진은 public/media/photos/, 영상은 public/media/videos/ 에 넣으세요.
 * 2) 아래 항목의 src 에 경로를 적으면 됩니다. 예: 'media/photos/eiffel-01.jpg'
 * 3) src 를 비워 두거나 파일이 없어도 게임은 멈추지 않고 손그림 플레이스홀더를 보여줍니다.
 *
 * unlock
 *  - 'always'           : 처음부터 앨범에 보임
 *  - 'visit:<장소id>'   : 그 장소에 처음 도착하면 열림
 *  - 'photo:<장소id>'   : 그 장소에서 사진을 찍으면 하나씩 열림 (셔터 1번 = 1장)
 *  - 'flag:<플래그>'    : 특정 이벤트를 보면 열림 (예: flag:busking-listened)
 *
 * 날짜·설명은 모두 임시 값입니다. 실제 기록으로 바꿔 주세요.
 */
export interface MediaEntry {
  id: string;
  location: string;
  type: 'photo' | 'video';
  src: string;
  title: string;
  date: string;
  caption: string;
  unlock: string;
  /** 플레이스홀더 그림 종류 */
  placeholder: 'airport' | 'eiffel' | 'view' | 'montmartre' | 'cathedral' | 'cafe' | 'metro' | 'room' | 'street';
}

export const MEDIA: MediaEntry[] = [
  { id: 'airport-01', location: 'airport', type: 'photo', src: '', title: '출발 게이트 앞에서', date: '20XX.XX.XX (임시)', caption: '설렘 반, 긴장 반.', unlock: 'visit:airport', placeholder: 'airport' },
  { id: 'eiffel-01', location: 'eiffel', type: 'photo', src: '', title: '처음 본 에펠탑', date: '20XX.XX.XX (임시)', caption: '생각보다 훨씬 컸다.', unlock: 'photo:eiffel', placeholder: 'eiffel' },
  { id: 'eiffel-02', location: 'eiffel', type: 'photo', src: '', title: '반짝이던 순간', date: '20XX.XX.XX (임시)', caption: '탑 전체가 반짝였다.', unlock: 'photo:eiffel', placeholder: 'eiffel' },
  { id: 'eiffel-03', location: 'eiffel', type: 'photo', src: '', title: '벤치에 앉아서', date: '20XX.XX.XX (임시)', caption: '다리가 아파도 웃음이 났다.', unlock: 'photo:eiffel', placeholder: 'street' },
  { id: 'view-01', location: 'observatory', type: 'photo', src: '', title: '우리 아래 펼쳐진 파리', date: '20XX.XX.XX (임시)', caption: '지붕, 지붕, 또 지붕.', unlock: 'visit:observatory', placeholder: 'view' },
  { id: 'view-02', location: 'observatory', type: 'photo', src: '', title: '노을이 지던 때', date: '20XX.XX.XX (임시)', caption: '하늘 색이 매분 바뀌었다.', unlock: 'photo:observatory', placeholder: 'view' },
  { id: 'montmartre-01', location: 'montmartre', type: 'photo', src: '', title: '언덕길', date: '20XX.XX.XX (임시)', caption: '계단을 오르다 숨이 찼다.', unlock: 'visit:montmartre', placeholder: 'montmartre' },
  { id: 'montmartre-video', location: 'montmartre', type: 'video', src: '', title: '그날의 버스킹', date: '20XX.XX.XX (임시)', caption: '실제 버스킹 영상을 media/videos/ 에 넣고 src 를 적어 주세요.', unlock: 'flag:busking-listened', placeholder: 'montmartre' },
  { id: 'montmartre-02', location: 'montmartre', type: 'photo', src: '', title: '골목의 화가들', date: '20XX.XX.XX (임시)', caption: '', unlock: 'photo:montmartre', placeholder: 'montmartre' },
  { id: 'cathedral-01', location: 'cathedral', type: 'photo', src: '', title: '스테인드글라스', date: '20XX.XX.XX (임시)', caption: '빛이 색을 입고 바닥에 내려앉았다.', unlock: 'visit:cathedral', placeholder: 'cathedral' },
  { id: 'cathedral-02', location: 'cathedral', type: 'photo', src: '', title: '촛불', date: '20XX.XX.XX (임시)', caption: '', unlock: 'photo:cathedral', placeholder: 'cathedral' },
  { id: 'cafe-01', location: 'cafe', type: 'photo', src: '', title: '아침의 크루아상', date: '20XX.XX.XX (임시)', caption: '', unlock: 'visit:cafe', placeholder: 'cafe' },
  { id: 'metro-01', location: 'cafe', type: 'photo', src: '', title: '메트로', date: '20XX.XX.XX (임시)', caption: '', unlock: 'flag:metro-ridden', placeholder: 'metro' },
  { id: 'street-01', location: 'cafe', type: 'photo', src: '', title: '길을 잃은 골목', date: '20XX.XX.XX (임시)', caption: '', unlock: 'photo:cafe', placeholder: 'street' },
  { id: 'hotel-01', location: 'hotel', type: 'photo', src: '', title: '숙소 창문', date: '20XX.XX.XX (임시)', caption: '밤새 이야기했던 방.', unlock: 'visit:hotel', placeholder: 'room' },
];

/** 장소별 앨범 페이지 순서와 제목 */
export const ALBUM_SECTIONS: { location: string; title: string; stamp: string }[] = [
  { location: 'airport', title: '떠나는 날', stamp: 'DEPART' },
  { location: 'eiffel', title: '반짝이던 에펠탑', stamp: 'EIFFEL' },
  { location: 'observatory', title: '우리 아래 펼쳐진 파리', stamp: 'VUE' },
  { location: 'montmartre', title: '몽마르트르의 노래', stamp: 'MONTMARTRE' },
  { location: 'cathedral', title: '우리의 소원', stamp: 'VOEU' },
  { location: 'cafe', title: '평범한 하루', stamp: 'CAFE' },
  { location: 'hotel', title: '숙소의 밤', stamp: 'HOTEL' },
];
