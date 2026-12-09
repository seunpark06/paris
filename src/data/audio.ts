/**
 * 사운드 설정
 * ------------------------------------------------------------------
 * 기본적으로 모든 음악과 공간음은 Web Audio로 실시간 합성됩니다(외부 음원 없음 → 저작권 걱정 없음).
 * 실제 여행 당시 녹음한 음원으로 바꾸고 싶다면 public/audio/ 에 파일을 넣고
 * 아래 src 에 경로를 적으세요. 파일이 없거나 재생이 실패하면 자동으로 합성 음원으로 돌아갑니다.
 */
export type TrackId =
  | 'title' | 'airport' | 'flight' | 'street' | 'observatory'
  | 'busking' | 'cathedral' | 'cafe' | 'room' | 'ending' | 'none';

export type AmbienceId = 'airport' | 'plane' | 'street' | 'wind' | 'cathedral' | 'cafe' | 'rain' | 'night' | 'metro' | 'none';

export const AUDIO_OVERRIDES: Partial<Record<TrackId | AmbienceId, { src: string; volume?: number }>> = {
  // busking: { src: 'audio/busking.mp3', volume: 0.9 },
  // ending: { src: 'audio/ending-piano.mp3' },
};
