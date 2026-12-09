import Phaser from 'phaser';

/** 씬 사이에서 이벤트를 주고받는 전역 버스 (월드 씬 ↔ UI 씬) */
export const bus = new Phaser.Events.EventEmitter();
