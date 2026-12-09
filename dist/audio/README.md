# 음악·환경음 교체하기

지금 게임의 모든 음악/환경음/효과음은 Web Audio 로 **코드에서 직접 합성**합니다 (외부 음원 없음, 저작권 문제 없음).

직접 녹음한 소리나 저작권 걱정 없는 음원(CC0 등)으로 바꾸고 싶다면:

1. 파일을 이 폴더에 넣습니다. 예: `public/audio/busking.mp3`
2. `src/data/audio.ts` 의 `AUDIO_OVERRIDES` 에 적습니다.

```ts
export const AUDIO_OVERRIDES = {
  busking: { src: 'audio/busking.mp3', volume: 0.9 },
  ending: { src: 'audio/ending-piano.mp3' },
};
```

키 목록 — 음악: `title` `airport` `flight` `street` `cafe` `observatory` `busking` `cathedral` `room` `ending`
환경음: `street` `airport` `plane` `wind` `cathedral` `cafe` `rain` `night` `metro`

- 파일은 반복 재생(loop)되고 장면 전환 때 자연스럽게 크로스페이드됩니다.
- 파일을 못 불러오면 자동으로 합성 음악으로 돌아갑니다.
- `busking` 은 몽마르트르에서 버스커와의 거리에 따라 볼륨·좌우가 바뀝니다.
