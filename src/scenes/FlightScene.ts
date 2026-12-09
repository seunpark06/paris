import Phaser from 'phaser';
import { ZOOM, FONT } from '../core/constants';
import { UIScene } from './UIScene';
import { Audio2 } from '../systems/AudioSystem';
import { Save } from '../systems/SaveSystem';
import { Flow } from '../systems/Flow';
import { getLines } from '../data/dialogues';
import { ITEM_MAP } from '../data/items';
import { TRIP } from '../data/trip';
import { buildEiffel } from '../art/eiffelArt';
import { buildSkyline } from '../art/buildingArt';
import { TimeOfDay } from '../systems/TimeOfDay';
import { wait, rng } from '../core/util';

/**
 * 비행기 창밖 컷신
 *  depart: 구름 → 노을 → 파리의 불빛 (오프닝 크레딧)
 *  return: 멀어지는 파리의 불빛 → 필름처럼 지나가는 추억들
 */
export class FlightScene extends Phaser.Scene {
  private sky!: Phaser.GameObjects.Graphics;
  private tod = new TimeOfDay(1);
  private layers: { o: Phaser.GameObjects.Image; v: number }[] = [];
  private city!: Phaser.GameObjects.Container;
  private mode: 'depart' | 'return' = 'depart';
  private stepIndex = 0;
  private skyKey = '';

  constructor() { super('Flight'); }

  init(data: { mode?: 'depart' | 'return'; stepIndex?: number }) {
    this.mode = data?.mode ?? 'depart';
    this.stepIndex = data?.stepIndex ?? Save.d.step;
    this.layers = [];
    this.skyKey = '';
  }

  create() {
    const UI = UIScene.I;
    UI.setHud(false);
    UI.setActors({}, this.cameras.main);
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    cam.centerOn(160, 90);
    this.sky = this.add.graphics().setDepth(0);
    this.tod.t = this.mode === 'depart' ? 1.0 : 3.0;

    // 해 / 달
    const sun = this.add.circle(200, 60, 8, 0xfff2c8).setDepth(1);
    const sunGlow = this.add.image(200, 60, 'glowSoft').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd9a0).setScale(0.8).setDepth(1).setAlpha(0.5);
    this.tweens.add({ targets: [sun, sunGlow], y: 150, duration: 26000 });

    // 별
    const stars: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < 50; i++) stars.push(this.add.image(100 + Math.random() * 120, 20 + Math.random() * 120, 'star', Math.floor(Math.random() * 2)).setDepth(1).setAlpha(0));

    // 도시 (아래)
    this.city = this.add.container(160, 220).setDepth(3);
    buildSkyline(this, 'flightCity', 260, 40, 77, '#1a2040', '#ffcf7a', 0.55);
    this.city.add(this.add.image(-130, 0, 'flightCity').setOrigin(0, 1));
    this.city.add(this.add.image(-130, 0, 'flightCity_lit').setOrigin(0, 1));
    const e = buildEiffel(this, 'eiffelTiny', 46, 11);
    this.city.add(this.add.image(-10, -4, 'eiffelTiny_lit').setOrigin(0.5, 1));
    const r = rng(5);
    for (let i = 0; i < 120; i++) {
      const d = this.add.image(-130 + r() * 260, -2 + r() * 40, 'px').setTint(r() > 0.3 ? 0xffd88a : 0xfff4e0).setAlpha(0.5 + r() * 0.5);
      this.city.add(d);
      this.tweens.add({ targets: d, alpha: 0.2, yoyo: true, repeat: -1, duration: 500 + r() * 2000 });
    }
    void e;

    // 구름 레이어
    for (let i = 0; i < 14; i++) {
      const c = this.add.image(Math.random() * 360, 40 + Math.random() * 120, 'cloud' + (i % 3)).setDepth(2 + (i % 2)).setAlpha(0.95);
      const v = 8 + Math.random() * 22;
      this.layers.push({ o: c, v });
    }

    // 기내
    this.add.image(0, 0, 'cabin').setOrigin(0).setDepth(10);

    Audio2.playAmbience('plane', 3);
    Audio2.playMusic('flight', 3);

    this.events.on('update', (_t: number, dt: number) => {
      const s = dt / 1000;
      this.layers.forEach((l) => {
        l.o.x -= l.v * s;
        if (l.o.x < -60) { l.o.x = 380; l.o.y = 40 + Math.random() * 120; }
        l.o.setTint(Phaser.Display.Color.HexStringToColor(this.tod.tintHex()).color);
      });
      stars.forEach((st, i) => st.setAlpha(this.tod.stars() * (0.6 + 0.4 * Math.sin(this.time.now / 500 + i))));
      sun.setAlpha(1 - this.tod.night());
      sunGlow.setAlpha(0.5 * (1 - this.tod.night()));
      this.drawSky();
    });

    if (this.mode === 'depart') this.depart(); else this.returnFlight();
  }

  private drawSky() {
    const [a, b, c] = this.tod.sky();
    const key = a + b + c;
    if (key === this.skyKey) return;
    this.skyKey = key;
    const g = this.sky;
    g.clear();
    const C = (h: string) => Phaser.Display.Color.HexStringToColor(h);
    for (let i = 0; i < 20; i++) {
      const f = i / 19;
      const col = f < 0.5 ? Phaser.Display.Color.Interpolate.ColorWithColor(C(a), C(b), 100, f * 200) : Phaser.Display.Color.Interpolate.ColorWithColor(C(b), C(c), 100, (f - 0.5) * 200);
      g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1).fillRect(0, i * 9, 320, 10);
    }
  }

  private tweenTod(to: number, ms: number) {
    return new Promise<void>((res) => this.tweens.addCounter({ from: this.tod.t, to, duration: ms, onUpdate: (tw) => { this.tod.t = tw.getValue() ?? to; }, onComplete: () => res() }));
  }

  private async depart() {
    const UI = UIScene.I;
    await UI.fadeIn(2000);
    await UI.say(getLines('flight.depart'));
    this.tweenTod(2.2, 16000);
    await UI.caption(TRIP.title, 3200, 150, 20);
    await UI.caption(TRIP.titleKo, 2600, 150, 14);
    await UI.caption(`made by ${TRIP.maker}`, 2600, 150, 12);
    await UI.caption(`with ${TRIP.friend}`, 2600, 150, 12);
    await this.tweenTod(3, 7000);
    this.tweens.add({ targets: this.city, y: 150, duration: 6000, ease: 'Sine.out' });
    await wait(this, 4000);
    await UI.say(getLines('flight.arrive'));
    await wait(this, 1200);
    Flow.goStep(this, this.stepIndex + 1);
  }

  private async returnFlight() {
    const UI = UIScene.I;
    this.city.y = 150;
    await UI.fadeIn(2000);
    this.tweens.add({ targets: this.city, y: 240, scale: 0.6, duration: 14000, ease: 'Sine.in' });
    await UI.caption('파리의 불빛이 점점 멀어진다.', 3600, 150, 13);
    await wait(this, 1500);
    await this.filmStrip();
    await wait(this, 800);
    Flow.goStep(this, this.stepIndex + 1);
  }

  /** 여행 중 모은 추억들이 필름처럼 지나간다 */
  private async filmStrip() {
    const UI = UIScene.I;
    const ui = UI;
    const frames: { tex?: string; icon?: string; label: string }[] = [];
    Save.d.items.forEach((id) => { const it = ITEM_MAP[id]; if (it) frames.push({ icon: 'icon-' + it.icon, label: it.name }); });
    for (const p of Save.d.photos.slice(-8)) {
      const key = 'film-' + p.id;
      if (!ui.textures.exists(key)) {
        await new Promise<void>((res) => { ui.textures.once('addtexture-' + key, () => res()); ui.textures.addBase64(key, p.data); setTimeout(res, 600); });
      }
      if (ui.textures.exists(key)) frames.push({ tex: key, label: '' });
    }
    if (!frames.length) frames.push({ label: '우리의 파리' });
    const strip = ui.add.container(700, 180).setDepth(840);
    const W = 150;
    const bg = ui.add.rectangle(0, 0, frames.length * W + 40, 120, 0x15110f).setOrigin(0, 0.5);
    strip.add(bg);
    for (let x = 6; x < frames.length * W + 40; x += 14) {
      strip.add(ui.add.rectangle(x, -52, 7, 6, 0xe8dcc4).setOrigin(0, 0.5));
      strip.add(ui.add.rectangle(x, 52, 7, 6, 0xe8dcc4).setOrigin(0, 0.5));
    }
    frames.forEach((f, i) => {
      const x = 20 + i * W + W / 2;
      strip.add(ui.add.rectangle(x, 0, W - 16, 86, 0x2a2220).setStrokeStyle(1, 0x5a4a40));
      if (f.tex) strip.add(ui.add.image(x, 0, f.tex).setDisplaySize(W - 20, 76).setTint(0xf0d8b8));
      else if (f.icon) {
        strip.add(ui.add.rectangle(x, 0, W - 20, 76, 0xefe0c2));
        strip.add(ui.add.image(x, -8, f.icon).setScale(3));
        strip.add(ui.add.text(x, 26, f.label, { fontFamily: FONT, fontSize: '10px', color: '#5a4038' }).setOrigin(0.5));
      } else strip.add(ui.add.text(x, 0, f.label, { fontFamily: FONT, fontSize: '12px', color: '#f3e6cc' }).setOrigin(0.5));
    });
    strip.setAlpha(0);
    ui.tweens.add({ targets: strip, alpha: 1, duration: 1200 });
    const dist = frames.length * W + 760;
    const dur = Math.max(9000, frames.length * 2600);
    await new Promise<void>((res) => ui.tweens.add({ targets: strip, x: 700 - dist, duration: dur, ease: 'Linear', onComplete: () => res() }));
    strip.destroy();
    await UI.caption('함께 걷던 모든 순간이, 한 장씩 지나갔다.', 3400, 180, 13);
  }
}
