/**
 * 대사 모음
 * ------------------------------------------------------------------
 * who: 'seeun' | 'hyeji' | 'narration' | 'player' | 'friend' | 그 밖의 이름(예: '안내 방송')
 *   - 'player'  : 지금 조작 중인 캐릭터
 *   - 'friend'  : 함께 걷는 친구 캐릭터
 *
 * ⚠ 아래 대사는 모두 임시입니다. 실제 그날 나눴던 말로 자유롭게 바꿔 주세요.
 *   코드 수정 없이 이 파일만 고치면 게임에 반영됩니다.
 */
export interface Line {
  who: string;
  text: string;
}

const L = (who: string, text: string): Line => ({ who, text });

export const DIALOGUE: Record<string, Line[]> = {
  // ───────── Chapter 01 · 공항 ─────────
  'airport.start': [
    L('narration', '이른 아침의 공항. 캐리어 바퀴 소리가 유난히 크게 들린다.'),
    L('friend', '드디어 오늘이다… 실감 나?'),
    L('player', '아니, 하나도. 비행기 타야 실감 날 것 같아.'),
    L('friend', '여권이랑 티켓부터 확인하자. 체크인 카운터는 저쪽이야.'),
  ],
  'airport.passport': [
    L('narration', '가방 앞주머니에서 여권을 꺼냈다. 사진 속 얼굴이 조금 어색하다.'),
    L('friend', '여권 확인 완료! 이제 티켓만 받으면 돼.'),
  ],
  'airport.counter-need-passport': [
    L('직원', 'Bonjour! 여권을 먼저 보여 주시겠어요?'),
    L('player', '아, 잠깐만요…! 여권이 어디 있더라.'),
  ],
  'airport.ticket': [
    L('직원', '파리행 탑승권입니다. 즐거운 여행 되세요.'),
    L('narration', '손에 쥔 얇은 종이 한 장이 이상하게 무겁고 소중했다.'),
  ],
  'airport.gate-locked': [
    L('friend', '탑승권이 있어야 게이트로 갈 수 있어. 카운터부터 들르자.'),
  ],
  'airport.board': [
    L('안내 방송', '파리행 승객 여러분께서는 지금 탑승해 주시기 바랍니다.'),
    L('friend', '가자, 파리!'),
    L('player', '응. 우리, 진짜 간다.'),
  ],
  'airport.window': [
    L('narration', '유리창 너머로 비행기 꼬리가 햇빛에 반짝인다.'),
    L('friend', '저 중에 하나가 우리를 파리에 데려다주겠지?'),
  ],
  'airport.board-departures': [
    L('narration', 'PARIS — ON TIME. 몇 번을 봐도 그 글자가 좋았다.'),
  ],
  'airport.return-start': [
    L('narration', '돌아가는 공항. 올 때와 같은 곳인데 공기가 조금 다르다.'),
    L('friend', '…벌써 끝났네.'),
    L('player', '그러게. 진짜 금방이었다.'),
  ],
  'airport.return-board': [
    L('안내 방송', '서울행 승객 여러분께서는 지금 탑승해 주시기 바랍니다. (임시)'),
    L('friend', '가자. …아니, 가기 싫다.'),
    L('player', '나도.'),
  ],

  // ───────── 비행 ─────────
  'flight.depart': [
    L('narration', '창밖으로 구름이 천천히 흘러간다.'),
  ],
  'flight.arrive': [
    L('friend', '저기 봐… 불빛이 보여.'),
    L('player', '파리다.'),
  ],

  // ───────── Chapter 02 · 에펠탑 ─────────
  'eiffel.start': [
    L('narration', '해 질 무렵의 파리. 돌바닥 위로 노을빛이 길게 누웠다.'),
    L('friend', '우와… 길거리부터 영화 같아.'),
    L('player', '에펠탑은 저쪽이래. 천천히 걸어가 보자.'),
  ],
  'eiffel.first-sight': [
    L('friend', '저기…! 나무 사이로 보여!'),
    L('player', '진짜 에펠탑이야. 사진으로만 보던 거.'),
  ],
  'eiffel.cafe': [
    L('narration', '테라스에 앉은 사람들이 느긋하게 잔을 기울인다.'),
    L('friend', '파리 사람들은 하루 종일 카페에 앉아 있는 것 같아.'),
  ],
  'eiffel.flowers': [
    L('narration', '꽃 가게 앞, 작약과 장미 냄새가 섞여 있다.'),
    L('friend', '꽃 한 송이 사서 숙소에 꽂아 둘까?'),
  ],
  'eiffel.near': [
    L('narration', '가까이 다가갈수록 탑은 하늘을 가득 채웠다.'),
  ],
  'eiffel.watch': [
    L('narration', '하늘이 깊은 남색으로 물들자, 탑에 불이 들어왔다.'),
    L('friend', '…예쁘다.'),
    L('player', '응. 말이 안 나와.'),
  ],
  'eiffel.sparkle': [
    L('narration', '그 순간, 탑 전체가 수천 개의 별처럼 반짝이기 시작했다.'),
    L('friend', '와아——!'),
    L('player', '지금 이거… 평생 기억할 것 같아.'),
    L('friend', '나도. 우리 지금 같이 보고 있는 거 맞지?'),
  ],
  'eiffel.bench': [
    L('narration', '벤치에 나란히 앉았다. 하루 종일 걸은 다리가 조금 저릿했다.'),
    L('friend', '여기 앉아 있으니까 시간이 멈춘 것 같아.'),
    L('player', '조금만 더 있다 가자.'),
  ],
  'eiffel.souvenir': [
    L('narration', '잔디 위에 작은 금빛 에펠탑이 떨어져 있다. …누가 흘린 걸까?'),
    L('friend', '기념품 가게에서 파는 거다! 이거 우리 기념으로 할까?'),
  ],
  'eiffel.exit-early': [
    L('friend', '에펠탑에 불 들어오는 거 보고 가자. 조금만 더 가까이!'),
  ],
  'eiffel.exit': [
    L('friend', '내일은 높은 데서 파리를 내려다보자.'),
    L('player', '좋아. 오늘은 여기까지.'),
  ],

  // ───────── Chapter 03 · 전망대 ─────────
  'observatory.start': [
    L('narration', '바람이 머리카락을 흩트렸다. 눈앞에 도시 전체가 펼쳐져 있다.'),
    L('friend', '…와.'),
    L('player', '말이 안 나온다, 진짜.'),
  ],
  'observatory.rail': [
    L('narration', '난간에 기대어 아무 말 없이 풍경을 바라봤다.'),
  ],
  'observatory.telescope': [
    L('narration', '망원경 너머로 작은 창문들과 굴뚝들이 보인다. 저 창문 하나하나에 누군가의 하루가 있다.'),
  ],
  'observatory.postcard': [
    L('narration', '기념품 매대에 오늘 하늘과 꼭 닮은 엽서가 꽂혀 있다.'),
    L('friend', '이거 사자. 나중에 보면 오늘이 생각날 거야.'),
  ],
  'observatory.lights': [
    L('friend', '봐, 불이 하나씩 켜져.'),
    L('player', '도시가 별자리가 되는 것 같아.'),
  ],
  'observatory.exit': [
    L('friend', '…조금 더 보고 갈까, 아니면 내려갈까?'),
  ],

  // ───────── Chapter 04 · 몽마르트르 ─────────
  'montmartre.start': [
    L('narration', '구불구불한 언덕길. 오래된 돌계단 위로 저녁 빛이 내려앉는다.'),
    L('friend', '계단 진짜 많다…'),
    L('player', '올라가면 뭔가 좋은 게 있을 거야.'),
  ],
  'montmartre.hear': [
    L('friend', '잠깐, 무슨 소리 들리지 않아?'),
    L('player', '기타 소리…? 위쪽에서 들리는 것 같아.'),
  ],
  'montmartre.painter': [
    L('narration', '화가가 캔버스 위에 오늘의 하늘을 옮겨 담고 있다.'),
    L('friend', '저 그림 속에 우리도 들어가면 좋겠다.'),
  ],
  'montmartre.find': [
    L('narration', '광장 한쪽, 가로등 아래에서 한 사람이 기타를 치고 있었다.'),
  ],
  'montmartre.listen': [
    L('narration', '우리는 광장 한편에 나란히 앉았다.'),
    L('narration', '낯선 노래였는데, 이상하게 오래 알던 노래처럼 들렸다.'),
    L('friend', '…좋다.'),
    L('player', '응. 지금 이 순간이 그냥, 좋다.'),
  ],
  'montmartre.listen-end': [
    L('friend', '우리 이 노래 평생 못 잊을 것 같아.'),
    L('player', '제목도 모르는데?'),
    L('friend', '그러니까 더.'),
  ],
  'montmartre.video-ask': [
    L('narration', '그날 찍어 둔 영상이 있다.'),
  ],
  'montmartre.exit-early': [
    L('friend', '저 기타 소리, 어디서 나는지 찾아보고 싶어.'),
  ],
  'montmartre.exit': [
    L('friend', '내일은 조용한 곳에 가 보고 싶어.'),
  ],

  // ───────── Chapter 05 · 성당 ─────────
  'cathedral.start': [
    L('narration', '무거운 문이 닫히자 바깥의 소음이 천천히 멀어졌다.'),
    L('friend', '(작은 목소리로) …여기 너무 조용하다.'),
    L('player', '(속삭이며) 응. 숨소리도 크게 들려.'),
  ],
  'cathedral.glass': [
    L('narration', '햇빛이 스테인드글라스를 지나 바닥에 여러 빛깔로 내려앉는다.'),
  ],
  'cathedral.candle-first': [
    L('narration', '작은 초에 불을 옮겨 붙였다. 주위가 은은하게 밝아진다.'),
  ],
  'cathedral.candle-more': [
    L('narration', '불꽃 하나가 더 늘었다.'),
  ],
  'cathedral.pew-invite': [
    L('friend', '(속삭이며) 우리 저기 잠깐 앉을까?'),
  ],
  'cathedral.wish': [
    L('narration', '우리는 나란히 앉아 눈을 감았다.'),
    L('narration', '그날, 우리는 각자의 소원을 마음속으로 빌었다.'),
  ],
  'cathedral.wish-after': [
    L('friend', '무슨 소원 빌었어?'),
    L('player', '비밀. 말하면 안 이루어진대.'),
    L('friend', '그럼 나도 비밀.'),
  ],
  'cathedral.exit-early': [
    L('friend', '(속삭이며) 가기 전에 잠깐 앉았다 가자.'),
  ],
  'cathedral.exit': [
    L('narration', '문을 열자 다시 도시의 소리가 밀려 들어왔다.'),
  ],

  // ───────── Chapter 06 · 평범한 하루 ─────────
  'daily.start': [
    L('narration', '특별한 계획이 없는 날. 그래서 더 파리 같았던 날.'),
    L('friend', '오늘은 그냥 걷자. 발 닿는 대로.'),
  ],
  'daily.croissant': [
    L('narration', '바삭, 하고 결이 부서진다. 버터 향이 입안 가득 퍼졌다.'),
    L('friend', '이거 한국 가면 생각날 것 같아.'),
  ],
  'daily.coffee': [
    L('narration', '작은 잔에서 김이 피어오른다. 창밖으로 사람들이 바쁘게 지나간다.'),
  ],
  'daily.souvenir': [
    L('narration', '엽서, 열쇠고리, 작은 에펠탑들. 가게 안이 반짝거린다.'),
    L('friend', '다 사고 싶다… 근데 캐리어가 이미 꽉 찼어.'),
  ],
  'daily.metro': [
    L('narration', '계단을 내려가자 지하철 특유의 냄새와 바람이 훅 불어왔다.'),
    L('friend', '방향 맞지? 이번엔 진짜 맞지?'),
  ],
  'daily.metro-after': [
    L('player', '…여기 어디야?'),
    L('friend', '음… 몰라! 그래도 예쁘니까 괜찮아.'),
  ],
  'daily.lost': [
    L('narration', '지도를 몇 번 돌려 봐도 여기가 어딘지 모르겠다.'),
    L('friend', '길 잃은 김에 저 골목 끝까지 가 볼까?'),
    L('player', '좋아. 길 잃는 것도 여행이지.'),
  ],
  'daily.receipt': [
    L('narration', '골목 끝의 작은 가게. 주머니 속에 영수증 한 장이 남았다.'),
  ],
  'daily.rain': [
    L('friend', '어, 비 온다!'),
    L('player', '숙소까지 뛰자!'),
  ],
  'daily.hotel': [
    L('friend', '숙소다…! 오늘 진짜 많이 걸었다.'),
  ],

  // ───────── 숙소 ─────────
  'room.night': [
    L('narration', '하루의 끝. 창밖으로 지붕들 너머의 불빛이 보인다.'),
    L('friend', '오늘 뭐가 제일 좋았어?'),
    L('player', '음… 전부? 너는?'),
    L('friend', '나도 전부. 근데 지금 이 시간도 좋아.'),
  ],
  'room.talk': [
    L('friend', '우리 나중에 또 오자. 꼭.'),
    L('player', '약속.'),
  ],
  'room.window': [
    L('narration', '창문 너머 멀리서 에펠탑이 반짝인다.'),
  ],
  'room.sleep': [
    L('narration', '불을 끄고 누워서도 한참 동안 이야기를 나눴다.'),
    L('narration', '무슨 이야기였는지는 다 기억나지 않지만, 많이 웃었던 것만은 기억한다.'),
  ],
  'room.final-start': [
    L('narration', '여행의 마지막 날 아침.'),
    L('friend', '짐 싸기 싫다…'),
    L('player', '나도. 그래도 비행기는 기다려 주지 않으니까.'),
  ],
  'room.pack': [
    L('narration', '하나하나 캐리어에 담는다. 올 때보다 조금 무거워졌다.'),
  ],
  'room.pack-done': [
    L('friend', '다 챙겼지? …가자.'),
  ],
  'room.letter': [
    L('narration', '베개 밑에서 접힌 종이 한 장이 나왔다.'),
  ],

  // ───────── 동행 캐릭터에게 말 걸기 (장소별 랜덤) ─────────
  'chat.Airport': [L('friend', '비행기에서 뭐 볼지 정했어?'), L('friend', '면세점 구경은… 돌아올 때 하자.')],
  'chat.Eiffel': [L('friend', '여기 공기 냄새부터 달라.'), L('friend', '발 아프면 말해. 쉬었다 가자.'), L('friend', '저 카페 테라스 진짜 예쁘다.')],
  'chat.Observatory': [L('friend', '바람 좋다.'), L('friend', '그냥 여기 계속 있고 싶어.'), L('friend', '저기 우리 숙소도 보일까?')],
  'chat.Montmartre': [L('friend', '계단 하나만 더… 하나만 더…'), L('friend', '이 동네는 골목마다 그림 같아.')],
  'chat.Cathedral': [L('friend', '(속삭이며) 천장이 끝이 안 보여.'), L('friend', '(속삭이며) 여기선 시간이 천천히 가는 것 같아.')],
  'chat.Daily': [L('friend', '오늘은 아무것도 안 해도 좋은 날.'), L('friend', '저 빵집 냄새 맡았어?')],
  'chat.Room': [L('friend', '내일 뭐 입지…'), L('friend', '불 끄기 전에 오늘 사진 한 번만 더 보자.')],
};

export function getLines(key: string): Line[] {
  return DIALOGUE[key] ?? [];
}
