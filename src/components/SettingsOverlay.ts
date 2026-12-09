import Phaser from 'phaser';
import { GAME_W, FONT, FONT_BOLD } from '../core/constants';
import { OverlayBase, paperTexture, INK } from './OverlayBase';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { UIScene } from '../scenes/UIScene';
import { Flow } from '../systems/Flow';

const SPEEDS: [number, string][] = [[0, '느리게'], [1, '보통'], [2, '빠르게']];

/** 설정: 음악/효과음, 필름 그레인, 글자 속도, 타이틀로, 기록 지우기 */
export class SettingsOverlay extends OverlayBase {
  private rows: { draw: () => void }[] = [];
  private confirmStage = 0;
  private resetBtn!: Phaser.GameObjects.Text;

  constructor() { super('Settings'); }

  build() {
    this.rows = [];
    this.confirmStage = 0;
    const R = this.root;
    paperTexture(this, 'settingsPaper', 360, 290, 71);
    R.add(this.add.image(GAME_W / 2, 186, 'settingsPaper'));
    R.add(this.add.image(GAME_W / 2, 44, 'tapeBlue').setScale(2, 1.3).setAngle(2));
    R.add(this.add.text(GAME_W / 2, 66, '설정', { fontFamily: FONT_BOLD, fontSize: '16px', color: INK }).setOrigin(0.5));
    const s = Save.d.settings;
    const apply = () => { Save.save(); UIScene.I.applySettings(); };

    this.slider(100, '음악', () => s.music, (v) => { s.music = v; apply(); });
    this.slider(132, '효과음', () => s.sfx, (v) => { s.sfx = v; apply(); Audio2.sfx('blip', { vol: 0.6 }); });
    this.toggle(164, '필름 그레인 · 비네트', () => s.grain, (v) => { s.grain = v; apply(); });
    // 전체 화면 (지원하는 브라우저만 — 안드로이드 크롬 등. 아이폰 사파리는 지원하지 않음)
    if (this.scale.fullscreen.available) {
      this.label(224, '전체 화면');
      const fsBtn = this.add.text(300, 224, '', { fontFamily: FONT, fontSize: '11px', color: INK, backgroundColor: '#f9eed6', padding: { x: 8, y: 3 } }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
      const draw = () => fsBtn.setText(this.scale.isFullscreen ? '● 켜짐' : '○ 꺼짐 (주소창 숨기기)');
      // 브라우저 정책상 전체 화면은 손을 뗄 때(pointerup) 요청해야 한다
      fsBtn.on('pointerup', () => { if (this.scale.isFullscreen) this.scale.stopFullscreen(); else this.scale.startFullscreen(); this.time.delayedCall(300, draw); });
      this.root.add(fsBtn);
      draw();
    }
    this.choice(196, '대사 속도', SPEEDS.map((x) => x[1]), () => SPEEDS.findIndex((x) => x[0] === s.textSpeed), (i) => { s.textSpeed = SPEEDS[i][0]; apply(); });

    // 게임 중이면 타이틀로
    const inWorld = this.scene.manager.getScenes(false).some((sc) => !['UI', 'Title', 'Boot', 'Settings', 'Album', 'Diary', 'MapOverlay'].includes(sc.scene.key) && (sc.sys.isActive() || sc.sys.isPaused()));
    if (inWorld) {
      this.button(GAME_W / 2 - 70, 248, '타이틀로 돌아가기', () => {
        this.closing = true;
        Flow.travel(this, 'Title', {});
      }, { size: 11 });
    }
    this.resetBtn = this.button(inWorld ? GAME_W / 2 + 76 : GAME_W / 2, 248, '모든 기록 지우기', () => this.reset(), { size: 11, color: '#7a2f34' });
    R.add(this.add.text(GAME_W / 2, 286, '진행 상황·사진·소원은 이 브라우저(LocalStorage)에만 저장돼요.\n다른 기기나 브라우저와는 공유되지 않아요.', { fontFamily: FONT, fontSize: '9px', color: '#8a7258', align: 'center', lineSpacing: 4 }).setOrigin(0.5));
    R.add(this.add.text(GAME_W / 2, 314, '이동 ←↑↓→/WASD · 달리기 Shift · 상호작용 E/Space · 지도 M · 일기장 B · 앨범 L · 사진 C', { fontFamily: FONT, fontSize: '8px', color: '#a8967e' }).setOrigin(0.5));
  }

  private label(y: number, text: string) {
    this.root.add(this.add.text(186, y, text, { fontFamily: FONT, fontSize: '12px', color: INK }).setOrigin(0, 0.5));
  }

  private slider(y: number, name: string, get: () => number, set: (v: number) => void) {
    this.label(y, name);
    const x0 = 300, w = 150;
    const bar = this.add.rectangle(x0, y, w, 6, 0xdcc8a4).setOrigin(0, 0.5).setStrokeStyle(1, 0x8a7258);
    const fill = this.add.rectangle(x0, y, w * get(), 6, 0xb84a46).setOrigin(0, 0.5);
    const knob = this.add.rectangle(x0 + w * get(), y, 8, 14, 0x2a1d23);
    const val = this.add.text(x0 + w + 12, y, '', { fontFamily: FONT, fontSize: '10px', color: '#7a5e48' }).setOrigin(0, 0.5);
    const hit = this.add.zone(x0 - 6, y, w + 12, 22).setOrigin(0, 0.5).setInteractive({ useHandCursor: true, draggable: true });
    const draw = () => { const v = get(); fill.width = w * v; knob.x = x0 + w * v; val.setText(`${Math.round(v * 100)}%`); };
    const at = (px: number) => { set(Math.round(Math.max(0, Math.min(1, (px - x0) / w)) * 20) / 20); draw(); };
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => at(p.x));
    hit.on('drag', (p: Phaser.Input.Pointer) => at(p.x));
    const minus = this.add.text(x0 - 14, y, '−', { fontFamily: FONT, fontSize: '12px', color: INK }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    minus.on('pointerdown', () => { set(Math.max(0, Math.round((get() - 0.1) * 10) / 10)); draw(); });
    this.root.add([bar, fill, knob, val, hit, minus]);
    draw();
    this.rows.push({ draw });
  }

  private toggle(y: number, name: string, get: () => boolean, set: (v: boolean) => void) {
    this.label(y, name);
    const t = this.add.text(300, y, '', { fontFamily: FONT, fontSize: '11px', color: INK, backgroundColor: '#f9eed6', padding: { x: 8, y: 3 } }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
    const draw = () => t.setText(get() ? '● 켜짐' : '○ 꺼짐');
    t.on('pointerdown', () => { set(!get()); draw(); Audio2.sfx('ui', { vol: 0.5 }); });
    this.root.add(t);
    draw();
  }

  private choice(y: number, name: string, opts: string[], get: () => number, set: (i: number) => void) {
    this.label(y, name);
    const ts = opts.map((o, i) => {
      const t = this.add.text(300 + i * 56, y, o, { fontFamily: FONT, fontSize: '11px', color: INK, padding: { x: 6, y: 3 } }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { set(i); draw(); Audio2.sfx('ui', { vol: 0.5 }); });
      return t;
    });
    const draw = () => ts.forEach((t, i) => t.setStyle({ backgroundColor: i === get() ? '#f4d48a' : '#f9eed6' }));
    this.root.add(ts);
    draw();
  }

  private reset() {
    if (this.confirmStage === 0) {
      this.confirmStage = 1;
      this.resetBtn.setText('정말 지울까요? (한 번 더)');
      this.time.delayedCall(4000, () => { if (this.confirmStage === 1 && this.resetBtn.active) { this.confirmStage = 0; this.resetBtn.setText('모든 기록 지우기'); } });
      return;
    }
    Save.resetAll();
    this.resetBtn.setText('지웠어요');
    this.closing = true;
    this.time.delayedCall(600, () => Flow.travel(this, 'Title', {}));
  }
}
