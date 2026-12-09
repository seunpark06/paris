/**
 * 여행 지도에 표시되는 장소들.
 * name 은 게임 속 표시 이름, realName 은 실제 장소명(아직 모르면 비워 두세요).
 * mapX/mapY 는 손그림 지도(480x300) 위 좌표입니다.
 */
export interface LocationDef {
  id: string;
  name: string;
  realName: string;
  scene: string;
  mapX: number;
  mapY: number;
  icon: 'plane' | 'tower' | 'view' | 'hill' | 'church' | 'cup' | 'bed';
  /** 자유 여행 모드에서 방문 가능한지 */
  free: boolean;
}

export const LOCATIONS: LocationDef[] = [
  { id: 'airport', name: '공항', realName: '', scene: 'Airport', mapX: 420, mapY: 64, icon: 'plane', free: true },
  { id: 'eiffel', name: '에펠탑', realName: 'Tour Eiffel', scene: 'Eiffel', mapX: 92, mapY: 186, icon: 'tower', free: true },
  { id: 'observatory', name: '전망대', realName: '(장소명 임시)', scene: 'Observatory', mapX: 182, mapY: 238, icon: 'view', free: true },
  { id: 'montmartre', name: '몽마르트르', realName: 'Montmartre', scene: 'Montmartre', mapX: 268, mapY: 58, icon: 'hill', free: true },
  { id: 'cathedral', name: '성당', realName: '(성당 이름 임시)', scene: 'Cathedral', mapX: 300, mapY: 172, icon: 'church', free: true },
  { id: 'cafe', name: '카페', realName: '(카페 이름 임시)', scene: 'Daily', mapX: 362, mapY: 214, icon: 'cup', free: true },
  { id: 'hotel', name: '숙소', realName: '(숙소 이름 임시)', scene: 'Room', mapX: 398, mapY: 148, icon: 'bed', free: true },
];

export const LOCATION_MAP: Record<string, LocationDef> = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));
