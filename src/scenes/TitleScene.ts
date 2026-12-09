import Phaser from 'phaser';
import { GAME_W, GAME_H, FONT, FONT_BOLD } from '../core/constants';
import { UIScene } from './UIScene';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { Flow } from '../systems/Flow';
import { TRIP } from '../data/trip';
import { CHARACTERS, type CharId } from '../data/characters';
import { buildEiffel } from '../art/eiffelArt';
import { buildSkyline } from '../art/buildingArt';
import { wait } from '../core/util';

/**
 * 타이틀: 파리의 야경과 반짝이는 에펠탑, 그 앞에 선 세은과 혜지의 뒷모습.
 * 아트는 2배 확대 컨테이너에 그리고, 글자는 1배로 또렷하게.
 */
export class TitleScene extends Phaser.Scene {
  private world!: Phaser.GameObjects.Container;
  private menu: { t: Phaser.GameObjects.Text; fn: () => void; enabled: boolean }[] = [];
  private sel = 0;
  private sparks: Phaser.GameObjects.Image[] = [];
  private ready = false;
  private modal: Phaser.GameObjects.Container | null = null;
  private hint!: Phaser.GameObjects.Text;

  constructor() { super('Title'); }

  create(data: { fromEnding?: boolean } = {}) {
    this.menu = []; this.sparks = []; this.sel = 0; this.ready = false; this.modal = null;
    const UI = UIScene.I;
    UI.setHud(false);
    UI.setActors({}, null);
    UI.setBlack();
    this.world = this.add.container(0, 0).setScale(2);
    const W = this.world;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { W.add(o); return o; };

    // 하늘
    const g = add(this.add.graphics());
    const bands = ['#0b1026', '#0e1430', '#121a3c', '#172046', '#1c2650', '#232d58', '#2c3462', '#3a3e6c', '#4c4672', '#5e4e74'];
    bands.forEach((c, i) => { g.fillStyle(Phaser.Display.Color.HexStringToColor(c).color, 1); g.fillRect(0, i * 13, 320, 14); });
    for (let i = 0; i < 90; i++) {
      const s = add(this.add.sprite(Math.random() * 320, Math.random() * 100, 'star', Math.floor(Math.random() * 3)));
      this.tweens.add({ targets: s, alpha: { from: 0.2 + Math.random() * 0.3, to: 1 }, yoyo: true, repeat: -1, duration: 900 + Math.random() * 2200, delay: Math.random() * 2000 });
    }
    // 달
    const moon = add(this.add.circle(292, 26, 8, 0xfff2d6));
    add(this.add.circle(266, 27, 8, 0x121a3c).setAlpha(0.0));
    const mg = add(this.add.image(292, 26, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff0c8).setScale(1.2).setAlpha(0.35));
    void moon; void mg;
    // 구름
    for (let i = 0; i < 4; i++) {
      const c = add(this.add.image(Math.random() * 320, 20 + Math.random() * 50, 'cloud' + (i % 3)).setTint(0x4a4e80).setAlpha(0.55));
      this.tweens.add({ targets: c, x: c.x + 360, duration: 120000 + Math.random() * 60000, repeat: -1, onRepeat: () => { c.x = -100; } });
    }
    // 원경 스카이라인
    buildSkyline(this, 'titleSky1', 340, 70, 5, '#1a2248', '#ffcf7a', 0.25);
    buildSkyline(this, 'titleSky2', 340, 56, 9, '#11183a', '#ffd88a', 0.35);
    add(this.add.image(-10, 140, 'titleSky1').setOrigin(0, 1));
    add(this.add.image(-10, 140, 'titleSky1_lit').setOrigin(0, 1).setAlpha(0.8));
    // 에펠탑
    const e = buildEiffel(this, 'eiffelTitle', 150, 7);
    const ex = 212 - e.w / 2, ey = 148 - e.h;
    add(this.add.image(ex, ey, 'eiffelTitle').setOrigin(0).setTint(0x3a3050));
    const lit = add(this.add.image(ex, ey, 'eiffelTitle_lit').setOrigin(0));
    const halo = add(this.add.image(212, 100, 'glowSoft').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb860).setScale(1.6, 2.2).setAlpha(0.22));
    this.tweens.add({ targets: halo, alpha: 0.3, yoyo: true, repeat: -1, duration: 2600 });
    void lit;
    e.sparks.forEach(([x, y]) => {
      const s = add(this.add.image(ex + x, ey + y, 'dot').setScale(0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0));
      this.sparks.push(s);
    });
    // 탑 꼭대기 서치라이트
    const beam = add(this.add.triangle(212, ey + e.beaconY, 0, 0, 140, -6, 140, 6, 0xfff2c0, 0.12).setOrigin(0, 0.5).setBlendMode(Phaser.BlendModes.ADD));
    this.tweens.add({ targets: beam, scaleX: { from: 1, to: -1 }, yoyo: true, repeat: -1, duration: 4200, ease: 'Sine.inOut' });
    add(this.add.image(-10, 150, 'titleSky2').setOrigin(0, 1));
    add(this.add.image(-10, 150, 'titleSky2_lit').setOrigin(0, 1).setAlpha(0.9));
    // 전경: 잔디 공원 + 가로등
    const fg = add(this.add.graphics());
    fg.fillStyle(0x1b2a2a, 1).fillRect(0, 148, 320, 40);
    fg.fillStyle(0x223434, 1).fillRect(0, 148, 320, 2);
    fg.fillStyle(0x2a2a3a, 1).fillRect(160, 150, 100, 40);
    fg.fillStyle(0x34344a, 1).fillRect(160, 150, 100, 1);
    [[70, 170], [250, 170]].forEach(([x, y]) => {
      add(this.add.image(x, y, 'lamp').setOrigin(0.5, 1).setTint(0x8088b0));
      const l = add(this.add.image(x, y - 38, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc870).setScale(0.9).setAlpha(0.75));
      this.tweens.add({ targets: l, alpha: 0.6, yoyo: true, repeat: -1, duration: 1800 + Math.random() * 800 });
    });
    add(this.add.image(30, 178, 'bench').setOrigin(0.5, 1).setTint(0x7078a0));
    // 두 사람의 뒷모습
    const back = 1 * 9; // 위쪽(뒷모습) 행 첫 프레임
    add(this.add.image(196, 176, 'shadow').setOrigin(0.5, 0.6).setAlpha(0.8));
    add(this.add.image(214, 176, 'shadow').setOrigin(0.5, 0.6).setAlpha(0.8));
    const a = add(this.add.sprite(196, 176, 'seeun', back).setOrigin(0.5, 1).setTint(0xb8b8e0));
    const b = add(this.add.sprite(214, 176, 'hyeji', back).setOrigin(0.5, 1).setTint(0xb8b8e0));
    void a; void b;
    // 은은한 반딧불/먼지
    for (let i = 0; i < 14; i++) {
      const d = add(this.add.image(Math.random() * 320, 120 + Math.random() * 60, 'dust').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd890).setAlpha(0));
      this.tweens.add({ targets: d, alpha: { from: 0, to: 0.7 }, y: d.y - 12, yoyo: true, repeat: -1, duration: 2500 + Math.random() * 2500, delay: Math.random() * 3000 });
    }

    // 정기적인 반짝임
    this.time.addEvent({ delay: 14000, loop: true, startAt: 9000, callback: () => this.sparkle(5000) });

    // 글자
    const title = this.add.text(40, 52, TRIP.title, { fontFamily: FONT_BOLD, fontSize: '22px', color: '#f8ecd4', stroke: '#151d33', strokeThickness: 4 }).setOrigin(0, 0.5).setAlpha(0);
    const ko = this.add.text(42, 80, TRIP.titleKo, { fontFamily: FONT, fontSize: '13px', color: '#eda7b1', stroke: '#151d33', strokeThickness: 3 }).setOrigin(0, 0.5).setAlpha(0);
    const tag = this.add.text(42, 102, `“${TRIP.tagline}”`, { fontFamily: FONT, fontSize: '11px', color: '#d4c8b8', stroke: '#151d33', strokeThickness: 3 }).setOrigin(0, 0.5).setAlpha(0);

    const items: [string, () => void, boolean][] = [
      ['새로운 여행 시작', () => this.newJourney(), true],
      ['이어서 여행하기', () => this.continueJourney(), Save.hasProgress()],
      ['추억 앨범', () => UI.openOverlay('Album'), true],
      ['설정', () => UI.openOverlay('Settings'), true],
    ];
    if (Save.d.endingSeen) items.splice(2, 0, ['자유 여행하기', () => this.freeTravel(), true]);
    const startY = GAME_H - 30 - items.length * 20;
    items.forEach(([label, fn, enabled], i) => {
      const t = this.add.text(GAME_W - 70, startY + i * 20, label, { fontFamily: FONT, fontSize: '12px', color: enabled ? '#f3e6cc' : '#6a6478', stroke: '#151d33', strokeThickness: 3 }).setOrigin(1, 0.5).setAlpha(0);
      if (enabled) {
        t.setInteractive({ useHandCursor: true });
        t.on('pointerover', () => { this.sel = i; this.refresh(); });
        t.on('pointerdown', () => { Audio2.unlock(); this.sel = i; this.refresh(); this.choose(); });
      }
      this.menu.push({ t, fn, enabled });
    });
    this.hint = this.add.text(16, GAME_H - 18, '♪ 아무 곳이나 누르면 음악이 시작돼요', { fontFamily: FONT, fontSize: '10px', color: '#8a86a0' }).setAlpha(0);
    const credit = this.add.text(16, 14, `made by ${TRIP.maker}, for ${TRIP.friend}`, { fontFamily: FONT, fontSize: '10px', color: '#6a6890' }).setAlpha(0);

    // 키보드
    const kb = this.input.keyboard!;
    const nav = (d: number) => {
      if (!this.ready || this.modal || UI.overlayOpen) return;
      let n = this.sel;
      do { n = (n + d + this.menu.length) % this.menu.length; } while (!this.menu[n].enabled);
      this.sel = n; this.refresh(); Audio2.sfx('ui', { vol: 0.5 });
    };
    kb.on('keydown-UP', () => nav(-1)); kb.on('keydown-W', () => nav(-1));
    kb.on('keydown-DOWN', () => nav(1)); kb.on('keydown-S', () => nav(1));
    const ok = () => { Audio2.unlock(); if (this.ready && !this.modal && !UI.overlayOpen) this.choose(); };
    kb.on('keydown-ENTER', ok); kb.on('keydown-SPACE', ok); kb.on('keydown-E', ok);
    this.input.on('pointerdown', () => Audio2.unlock());
    Audio2.onUnlock(() => this.hint?.active && this.tweens.add({ targets: this.hint, alpha: 0, duration: 800 }));

    Audio2.playMusic('title', 3);
    Audio2.playAmbience('night', 3);

    // 등장 연출
    (async () => {
      await UI.fadeIn(data.fromEnding ? 1800 : 2600);
      this.tweens.add({ targets: title, alpha: 1, y: 48, duration: 1800 });
      await wait(this, 700);
      this.tweens.add({ targets: ko, alpha: 1, duration: 1500 });
      await wait(this, 700);
      this.tweens.add({ targets: tag, alpha: 1, duration: 1500 });
      await wait(this, 600);
      this.menu.forEach((m, i) => this.tweens.add({ targets: m.t, alpha: 1, duration: 800, delay: i * 120 }));
      this.tweens.add({ targets: credit, alpha: 1, duration: 1500 });
      if (!Audio2.unlocked) this.tweens.add({ targets: this.hint, alpha: 1, duration: 1000 });
      this.sel = Save.hasProgress() && this.menu[1].enabled ? 1 : 0;
      this.refresh();
      this.ready = true;
      this.sparkle(4000);
    })();
  }

  private refresh() {
    this.menu.forEach((m, i) => {
      const on = i === this.sel && m.enabled;
      m.t.setColor(!m.enabled ? '#6a6478' : on ? '#f4d48a' : '#f3e6cc');
      m.t.setText((on ? '✦ ' : '') + m.t.text.replace('✦ ', ''));
    });
  }

  private choose() {
    const m = this.menu[this.sel];
    if (!m?.enabled) return;
    Audio2.sfx('ui');
    m.fn();
  }

  private sparkle(ms: number) {
    Audio2.sfx('sparkle', { vol: 0.35 });
    const end = this.time.now + ms;
    const ev = this.time.addEvent({
      delay: 60, loop: true, callback: () => {
        this.sparks.forEach((s) => s.setAlpha(Math.random() < 0.18 ? 1 : 0));
        if (this.time.now > end) { ev.remove(); this.sparks.forEach((s) => s.setAlpha(0)); }
      },
    });
  }

  private newJourney() {
    this.ready = false;
    const c = this.add.container(0, 0).setDepth(100);
    this.modal = c;
    const bg = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0b0a10, 0.72).setOrigin(0).setInteractive();
    const q = this.add.text(GAME_W / 2, 74, '누구의 발걸음으로 그날을 걸어 볼까요?', { fontFamily: FONT, fontSize: '13px', color: '#f3e6cc' }).setOrigin(0.5);
    const note = this.add.text(GAME_W / 2, GAME_H - 52, '선택하지 않은 친구는 옆에서 함께 걸어요.\n지금까지 모은 추억(앨범·다이어리)은 그대로 남아요.', { fontFamily: FONT, fontSize: '10px', color: '#a89a88', align: 'center', lineSpacing: 4 }).setOrigin(0.5);
    c.add([bg, q, note]);
    const ids: CharId[] = ['seeun', 'hyeji'];
    let pick = Save.d.player === 'hyeji' ? 1 : 0;
    const cards: Phaser.GameObjects.Container[] = [];
    ids.forEach((id, i) => {
      const x = GAME_W / 2 + (i === 0 ? -80 : 80);
      const card = this.add.container(x, 170);
      const frame = this.add.rectangle(0, 0, 110, 130, 0xfbf3e1).setStrokeStyle(2, 0x2a1d23).setInteractive({ useHandCursor: true });
      const spr = this.add.sprite(0, 30, id, 0).setOrigin(0.5, 1).setScale(3);
      spr.play(`${id}-idle-down`);
      const name = this.add.text(0, 46, CHARACTERS[id].name, { fontFamily: FONT_BOLD, fontSize: '13px', color: '#2a1d23' }).setOrigin(0.5);
      card.add([frame, spr, name]);
      frame.on('pointerover', () => { pick = i; upd(); });
      frame.on('pointerdown', () => { pick = i; upd(); confirm(); });
      c.add(card);
      cards.push(card);
    });
    const upd = () => cards.forEach((cd, i) => {
      const fr = cd.list[0] as Phaser.GameObjects.Rectangle;
      fr.setFillStyle(i === pick ? 0xf9dfe4 : 0xfbf3e1);
      const spr = cd.list[1] as Phaser.GameObjects.Sprite;
      spr.play(`${ids[i]}-${i === pick ? 'wave' : 'idle'}-down`, true);
      cd.setScale(i === pick ? 1.05 : 1);
    });
    upd();
    const kb = this.input.keyboard!;
    const left = () => { pick = 0; upd(); }, right = () => { pick = 1; upd(); };
    const esc = () => close();
    let done = false;
    const confirm = () => {
      if (done) return;
      done = true;
      Audio2.sfx('ui');
      cleanup();
      Save.newJourney(ids[pick], true);
      this.startStory(0);
    };
    const cleanup = () => {
      kb.off('keydown-LEFT', left); kb.off('keydown-A', left); kb.off('keydown-RIGHT', right); kb.off('keydown-D', right);
      kb.off('keydown-ENTER', confirm); kb.off('keydown-E', confirm); kb.off('keydown-SPACE', confirm); kb.off('keydown-ESC', esc);
    };
    const close = () => { cleanup(); c.destroy(); this.modal = null; this.ready = true; };
    this.time.delayedCall(250, () => {
      kb.on('keydown-LEFT', left); kb.on('keydown-A', left); kb.on('keydown-RIGHT', right); kb.on('keydown-D', right);
      kb.on('keydown-ENTER', confirm); kb.on('keydown-E', confirm); kb.on('keydown-SPACE', confirm); kb.on('keydown-ESC', esc);
    });
  }

  private async startStory(step: number) {
    this.ready = false;
    Audio2.playMusic('none', 3);
    await Flow.goStep(this, step);
  }

  private continueJourney() {
    this.startStory(Save.d.step);
  }

  private freeTravel() {
    this.ready = false;
    Flow.travel(this, 'MapOverlay', { free: true, standalone: true });
  }
}
