import Phaser from 'phaser';
import { GAME_W, GAME_H, FONT, FONT_BOLD } from '../core/constants';
import { UIScene } from './UIScene';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { Flow } from '../systems/Flow';
import { TRIP, ENDING_LINES } from '../data/trip';
import { buildEiffel } from '../art/eiffelArt';
import { buildSkyline } from '../art/buildingArt';
import { wait } from '../core/util';

/**
 * 엔딩: 문장이 한 줄씩 떠오르고, 마지막엔 에펠탑 앞에 앉은 두 사람의 뒷모습.
 * 클릭/키 입력으로 다음 문장을 조금 빨리 볼 수 있다.
 */
export class EndingScene extends Phaser.Scene {
  private skip = false;
  private menu: { t: Phaser.GameObjects.Text; fn: () => void }[] = [];
  private sel = 0;
  private ready = false;
  private sparks: Phaser.GameObjects.Image[] = [];

  constructor() { super('Ending'); }

  create() {
    this.skip = false; this.menu = []; this.sel = 0; this.ready = false; this.sparks = [];
    const UI = UIScene.I;
    UI.setHud(false);
    UI.setActors({}, null);
    this.cameras.main.setBackgroundColor('#07060b');
    Audio2.playMusic('ending', 4);
    Audio2.playAmbience('night', 4);
    Save.d.endingSeen = true;
    Save.save();

    const adv = () => { this.skip = true; };
    this.input.on('pointerdown', adv);
    this.input.keyboard!.on('keydown-SPACE', adv);
    this.input.keyboard!.on('keydown-E', adv);
    this.input.keyboard!.on('keydown-ENTER', adv);

    // 은은히 떠다니는 빛가루
    for (let i = 0; i < 26; i++) {
      const d = this.add.image(Math.random() * GAME_W, Math.random() * GAME_H, 'dust').setScale(2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd890).setAlpha(0);
      this.tweens.add({ targets: d, alpha: { from: 0, to: 0.5 }, y: d.y - 30, yoyo: true, repeat: -1, duration: 3000 + Math.random() * 3000, delay: Math.random() * 4000 });
    }
    this.run();
  }

  private async hold(ms: number) {
    const end = this.time.now + ms;
    this.skip = false;
    while (this.time.now < end && !this.skip) await wait(this, 50);
    this.skip = false;
  }

  private async run() {
    const UI = UIScene.I;
    await UI.fadeIn(2500);
    await wait(this, 1200);
    // 문장들: 한 묶음(빈 줄 전까지)씩 쌓였다가 함께 사라진다
    const groups: string[][] = [[]];
    ENDING_LINES.forEach((l) => { if (l === '') groups.push([]); else groups[groups.length - 1].push(l); });
    for (const g of groups.filter((x) => x.length)) {
      const texts: Phaser.GameObjects.Text[] = [];
      const top = GAME_H / 2 - (g.length - 1) * 14;
      for (let i = 0; i < g.length; i++) {
        const t = this.add.text(GAME_W / 2, top + i * 28, g[i], { fontFamily: FONT, fontSize: '15px', color: '#f3e6cc' }).setOrigin(0.5).setAlpha(0);
        texts.push(t);
        this.tweens.add({ targets: t, alpha: 1, y: t.y - 4, duration: 1600, ease: 'Sine.out' });
        await this.hold(2300);
      }
      await this.hold(1800);
      this.tweens.add({ targets: texts, alpha: 0, duration: 1400 });
      await wait(this, 1600);
      texts.forEach((t) => t.destroy());
    }
    await wait(this, 800);
    await this.finalShot();
  }

  private async finalShot() {
    const UI = UIScene.I;
    await UI.fadeOut(1200);
    const W = this.add.container(0, 0).setScale(2);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { W.add(o); return o; };
    const g = add(this.add.graphics());
    const bands = ['#0b1026', '#0e1430', '#121a3c', '#172046', '#1c2650', '#232d58', '#2c3462', '#3a3e6c', '#4c4672', '#6a5276', '#7e5a74'];
    bands.forEach((c, i) => { g.fillStyle(Phaser.Display.Color.HexStringToColor(c).color, 1); g.fillRect(0, i * 13, 320, 14); });
    for (let i = 0; i < 80; i++) {
      const s = add(this.add.sprite(Math.random() * 320, Math.random() * 110, 'star', Math.floor(Math.random() * 3)));
      this.tweens.add({ targets: s, alpha: { from: 0.2, to: 1 }, yoyo: true, repeat: -1, duration: 900 + Math.random() * 2000, delay: Math.random() * 2000 });
    }
    buildSkyline(this, 'endSky', 340, 50, 77, '#141c40', '#ffd38a', 0.3);
    const e = buildEiffel(this, 'eiffelEnd', 160, 13);
    const TX = 216;
    const ex = TX - e.w / 2, ey = 150 - e.h;
    add(this.add.image(TX, 70, 'glowSoft').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb860).setScale(2.2, 3).setAlpha(0.25));
    add(this.add.image(ex, ey, 'eiffelEnd').setOrigin(0).setTint(0x3a3050));
    add(this.add.image(ex, ey, 'eiffelEnd_lit').setOrigin(0));
    e.sparks.forEach(([x, y]) => this.sparks.push(add(this.add.image(ex + x, ey + y, 'dot').setScale(0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0))));
    add(this.add.image(-10, 152, 'endSky').setOrigin(0, 1));
    add(this.add.image(-10, 152, 'endSky_lit').setOrigin(0, 1).setAlpha(0.9));
    const fg = add(this.add.graphics());
    fg.fillStyle(0x1b2a2a, 1).fillRect(0, 150, 320, 40);
    fg.fillStyle(0x24383a, 1).fillRect(0, 150, 320, 2);
    // 잔디 위에 나란히 앉은 뒷모습 (위쪽 행 + 앉기 프레임)
    const sitBack = 9 + 5;
    const pid = Save.d.player;
    const left = pid === 'seeun' ? 'seeun' : 'hyeji';
    const right = left === 'seeun' ? 'hyeji' : 'seeun';
    add(this.add.image(206, 174, 'shadow').setAlpha(0.7));
    add(this.add.image(222, 174, 'shadow').setAlpha(0.7));
    const a = add(this.add.sprite(206, 176, left, sitBack).setOrigin(0.5, 1).setTint(0xc0bce0));
    const b = add(this.add.sprite(222, 176, right, sitBack).setOrigin(0.5, 1).setTint(0xc0bce0));
    this.tweens.add({ targets: b, angle: { from: -1.5, to: 1.5 }, yoyo: true, repeat: -1, duration: 2400, ease: 'Sine.inOut' });
    this.tweens.add({ targets: a, angle: { from: 1.2, to: -1.2 }, yoyo: true, repeat: -1, duration: 2600, ease: 'Sine.inOut' });
    W.setAlpha(1);
    await UI.fadeIn(3000);
    this.sparkle(7000);
    await wait(this, 2200);
    const t1 = this.add.text(40, 70, 'Our Paris, Forever.', { fontFamily: FONT_BOLD, fontSize: '22px', color: '#f8ecd4', stroke: '#151d33', strokeThickness: 4 }).setOrigin(0, 0.5).setAlpha(0);
    this.tweens.add({ targets: t1, alpha: 1, duration: 2200 });
    await wait(this, 2200);
    const t2 = this.add.text(42, 100, TRIP.closing, { fontFamily: FONT, fontSize: '13px', color: '#eda7b1', stroke: '#151d33', strokeThickness: 3 }).setOrigin(0, 0.5).setAlpha(0);
    this.tweens.add({ targets: t2, alpha: 1, duration: 2200 });
    await wait(this, 3000);
    this.time.addEvent({ delay: 15000, loop: true, callback: () => this.sparkle(5000) });
    this.showMenu();
  }

  private sparkle(ms: number) {
    Audio2.sfx('sparkle', { vol: 0.3 });
    const end = this.time.now + ms;
    const ev = this.time.addEvent({
      delay: 60, loop: true, callback: () => {
        this.sparks.forEach((s) => s.setAlpha(Math.random() < 0.18 ? 1 : 0));
        if (this.time.now > end) { ev.remove(); this.sparks.forEach((s) => s.setAlpha(0)); }
      },
    });
  }

  private showMenu() {
    const UI = UIScene.I;
    const items: [string, () => void][] = [
      ['다시 그날로 돌아가기', () => { this.ready = false; Save.newJourney(Save.d.player, true); Audio2.playMusic('none', 3); Flow.goStep(this, 0); }],
      ['우리의 추억 앨범', () => UI.openOverlay('Album')],
      ['자유 여행하기', () => { this.ready = false; Flow.travel(this, 'MapOverlay', { free: true, standalone: true }); }],
      ['타이틀로', () => { this.ready = false; UI.fadeOut(1500).then(() => this.scene.start('Title', { fromEnding: true })); }],
    ];
    items.forEach(([label, fn], i) => {
      const t = this.add.text(42, GAME_H - 110 + i * 20, label, { fontFamily: FONT, fontSize: '12px', color: '#f3e6cc', stroke: '#151d33', strokeThickness: 3 }).setOrigin(0, 0.5).setAlpha(0).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => { this.sel = i; this.refresh(); });
      t.on('pointerdown', () => { if (this.ready && !UI.overlayOpen) { this.sel = i; this.refresh(); Audio2.sfx('ui'); fn(); } });
      this.tweens.add({ targets: t, alpha: 1, duration: 900, delay: i * 150 });
      this.menu.push({ t, fn });
    });
    const kb = this.input.keyboard!;
    kb.removeAllListeners();
    const nav = (d: number) => { if (!this.ready || UI.overlayOpen) return; this.sel = (this.sel + d + this.menu.length) % this.menu.length; this.refresh(); Audio2.sfx('ui', { vol: 0.5 }); };
    const ok = () => { if (this.ready && !UI.overlayOpen) { Audio2.sfx('ui'); this.menu[this.sel].fn(); } };
    kb.on('keydown-UP', () => nav(-1)); kb.on('keydown-W', () => nav(-1));
    kb.on('keydown-DOWN', () => nav(1)); kb.on('keydown-S', () => nav(1));
    kb.on('keydown-ENTER', ok); kb.on('keydown-SPACE', ok); kb.on('keydown-E', ok);
    this.refresh();
    this.time.delayedCall(700, () => { this.ready = true; });
  }

  private refresh() {
    this.menu.forEach((m, i) => {
      const on = i === this.sel;
      m.t.setColor(on ? '#f4d48a' : '#f3e6cc');
      m.t.setText((on ? '✦ ' : '') + m.t.text.replace('✦ ', ''));
    });
  }
}
