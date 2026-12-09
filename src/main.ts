import Phaser from 'phaser';
import './style.css';
import { GAME_W, GAME_H } from './core/constants';
import g11 from 'galmuri/dist/Galmuri11.woff2?url';
import g11b from 'galmuri/dist/Galmuri11-Bold.woff2?url';
import g9 from 'galmuri/dist/Galmuri9.woff2?url';
import { BootScene } from './scenes/BootScene';
import { UIScene } from './scenes/UIScene';
import { TitleScene } from './scenes/TitleScene';
import { AirportScene } from './scenes/AirportScene';
import { FlightScene } from './scenes/FlightScene';
import { EiffelScene } from './scenes/EiffelScene';
import { ObservatoryScene } from './scenes/ObservatoryScene';
import { MontmartreScene } from './scenes/MontmartreScene';
import { CathedralScene } from './scenes/CathedralScene';
import { DailyScene } from './scenes/DailyScene';
import { RoomScene } from './scenes/RoomScene';
import { EndingScene } from './scenes/EndingScene';
import { MapOverlay } from './components/MapOverlay';
import { DiaryOverlay } from './components/DiaryOverlay';
import { AlbumOverlay } from './components/AlbumOverlay';
import { SettingsOverlay } from './components/SettingsOverlay';

/** 픽셀 글꼴(Galmuri, SIL OFL)을 먼저 불러온 뒤 게임을 시작한다 */
async function loadFonts() {
  const faces = [
    new FontFace('Galmuri11', `url(${g11})`),
    new FontFace('Galmuri11Bold', `url(${g11b})`),
    new FontFace('Galmuri9', `url(${g9})`),
  ];
  await Promise.all(faces.map(async (f) => {
    try { const loaded = await f.load(); document.fonts.add(loaded); } catch { /* 시스템 글꼴로 대체 */ }
  }));
}

loadFonts().then(() => {
  (window as unknown as { __game: Phaser.Game }).__game = new Phaser.Game({
    type: Phaser.AUTO,
    width: GAME_W,
    height: GAME_H,
    parent: 'game',
    backgroundColor: '#0b0f1c',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 3 },
    fps: { target: 60, forceSetTimeOut: new URLSearchParams(location.search).has('timer') },
    scene: [
      BootScene, TitleScene, AirportScene, FlightScene, EiffelScene, ObservatoryScene, MontmartreScene,
      CathedralScene, DailyScene, RoomScene, EndingScene, UIScene, MapOverlay, DiaryOverlay, AlbumOverlay, SettingsOverlay,
    ],
  });
});
