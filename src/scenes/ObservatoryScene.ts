import Phaser from 'phaser';
import { ExploreScene } from './ExploreScene';
import { D } from '../core/constants';
import { buildSkyline } from '../art/buildingArt';
import { buildEiffel } from '../art/eiffelArt';
import { Px } from '../art/Px';
import { Save } from '../systems/SaveSystem';
import { rng, wait } from '../core/util';
import type { TrackId, AmbienceId } from '../data/audio';

/**
 * Chapter 03 · 우리 아래 펼쳐진 파리
 * 미션 없이 가만히 바라보기만 해도 좋은 곳. 시간이 흐르며 노을이 지고 도시에 불이 하나씩 켜진다.
 */
export class ObservatoryScene extends ExploreScene {
  location = 'observatory';
  music: TrackId = 'observatory';
  ambience: AmbienceId = 'wind';
  private cityLights: { b: Phaser.GameObjects.Image; th: number }[] = [];
  private lightsSaid = false;
  private river!: Phaser.GameObjects.TileSprite;
  private eiffelLit!: Phaser.GameObjects.Image;

  constructor() { super('Observatory'); }

  spawn() { return { x: 70, y: 166, face: 'right' as const }; }

  build() {
    this.worldW = 640;
    this.worldH = 180;
    this.tod.t = 1.5;
    if (this.data0.tod) this.tod.t = { morning: 0.2, day: 1, sunset: 2, night: 3 }[this.data0.tod];
    this.cityLights = [];
    this.lightsSaid = this.free;
    this.band = () => [158, 176];

    this.starfield(80, 120);
    this.clouds(8, 70, 130, 0.12, 0.85);
    this.birds(7, 110);

    // 원경: 언덕 위 하얀 성당, 먼 지붕들
    const hill = new Px(300, 40);
    hill.ellipse(150, 40, 150, 22, '#7d7694');
    const domeX = 150;
    hill.r(domeX - 18, 8, 36, 20, '#e8e2d4'); hill.disc(domeX, 8, 9, '#f3eee4'); hill.r(domeX - 1, -2, 2, 4, '#e8e2d4');
    hill.disc(domeX - 15, 14, 5, '#f3eee4'); hill.disc(domeX + 15, 14, 5, '#f3eee4'); hill.r(domeX + 20, 2, 5, 20, '#ece6da'); hill.disc(domeX + 22, 2, 3, '#f3eee4');
    hill.toTexture(this, 'hillDome');
    this.img('hillDome', 430, 86, D.FAR, undefined, 0.15).setOrigin(0.5, 1).setScale(0.6).setScrollFactor(0.15, 1);

    buildSkyline(this, 'obsFar', 900, 26, 41, '#8f88a8', '#ffd890', 0.25);
    buildSkyline(this, 'obsMid', 900, 34, 52, '#6e6688', '#ffcf7a', 0.35);
    buildSkyline(this, 'obsNear', 900, 42, 63, '#4e4866', '#ffc766', 0.45);
    this.img('obsFar', -40, 98, D.FAR + 1).setOrigin(0, 1).setScrollFactor(0.2, 1);
    this.litLayer(this.add.image(-40, 98, 'obsFar_lit').setOrigin(0, 1).setScrollFactor(0.2, 1).setDepth(D.FAR + 1.5), 0.5);

    // 멀리 에펠탑
    buildEiffel(this, 'eiffelFarObs', 88, 21);
    this.img('eiffelFarObs', 240, 100, D.FAR + 2).setOrigin(0.5, 1).setScrollFactor(0.25, 1);
    this.eiffelLit = this.add.image(240, 100, 'eiffelFarObs_lit').setOrigin(0.5, 1).setScrollFactor(0.25, 1).setDepth(D.FAR + 2.5);
    this.litLayer(this.eiffelLit, 1);

    // 강 (센 강)
    const rv = new Px(32, 8);
    rv.r(0, 0, 32, 8, '#5a6a92'); rv.dither(0, 0, 32, 8, '#7a8ab0', 0.25); rv.r(3, 2, 6, 1, '#a8b8d8'); rv.r(18, 5, 8, 1, '#a8b8d8');
    rv.toTexture(this, 'riverTile');
    this.river = this.add.tileSprite(-60, 98, 800, 8, 'riverTile').setOrigin(0).setScrollFactor(0.3, 1).setDepth(D.FAR + 3);
    this.shade(this.river);

    this.img('obsMid', -40, 124, D.FAR + 4).setOrigin(0, 1).setScrollFactor(0.35, 1);
    this.litLayer(this.add.image(-40, 124, 'obsMid_lit').setOrigin(0, 1).setScrollFactor(0.35, 1).setDepth(D.FAR + 4.5), 0.45);
    this.img('obsNear', -40, 148, D.FAR + 6).setOrigin(0, 1).setScrollFactor(0.5, 1);

    // 하나씩 켜지는 도시 불빛
    const r = rng(8);
    const layers: [number, number, number, number][] = [[0.2, 76, 98, 120], [0.35, 94, 124, 140], [0.5, 110, 146, 170]];
    layers.forEach(([sf, y0, y1, n]) => {
      for (let i = 0; i < n; i++) {
        const b = this.add.image(-40 + r() * 760, y0 + r() * (y1 - y0), 'px').setScrollFactor(sf, 1).setDepth(D.FAR + 7).setTint(r() > 0.25 ? 0xffd27a : 0xfff0d0).setAlpha(0);
        if (r() > 0.7) b.setScale(2, 1);
        this.cityLights.push({ b, th: r() });
      }
    });

    // 테라스
    const floor = new Px(32, 30);
    floor.r(0, 0, 32, 30, '#b8a690'); floor.dither(0, 0, 32, 30, '#a8967e', 0.2);
    for (let y = 0; y < 30; y += 10) floor.hline(0, 31, y, '#9a8870');
    floor.vline(0, 0, 29, '#9a8870'); floor.vline(16, 0, 29, '#a08e76');
    floor.toTexture(this, 'terraceFloor');
    this.tile('terraceFloor', 0, 150, 640, 30);
    // 난간 (돌 + 철제)
    const bal = new Px(16, 18);
    bal.r(0, 0, 16, 3, '#cdbca2'); bal.r(0, 0, 16, 1, '#e2d4bc'); bal.r(0, 15, 16, 3, '#b8a690');
    bal.r(3, 3, 3, 12, '#c4b29a'); bal.r(10, 3, 3, 12, '#c4b29a'); bal.r(3, 3, 1, 12, '#dccdb4'); bal.r(10, 3, 1, 12, '#dccdb4');
    bal.toTexture(this, 'balustrade');
    this.tile('balustrade', 0, 140, 640, 18, D.ACTORS + 150);
    this.block(0, 140, 640, 18);

    // 소품
    this.prop('telescope', 250, 162, [10, 4]);
    this.addInteract({ x: 250, y: 166, r: 20, label: '망원경', use: () => this.say('observatory.telescope') });
    this.prop('postcardStand', 560, 164, [12, 4]);
    this.addInteract({
      x: 560, y: 168, r: 20, label: '엽서 매대', use: async () => {
        await this.say('observatory.postcard');
        await this.collect('postcard');
      },
    });
    this.prop('bench', 400, 176, [28, 4]);
    this.addInteract({ x: 400, y: 170, r: 22, label: '벤치에 앉아 바라보기', use: () => this.sitAndWatch(400, 172) });
    this.addInteract({ x: 160, y: 160, r: 26, label: '난간에 기대어 보기', use: () => this.railWatch(160) });
    this.addInteract({ x: 470, y: 160, r: 26, label: '난간에 기대어 보기', use: () => this.railWatch(470) });
    this.prop('lamp', 300, 160, [4, 3]);
    this.light(300, 121, 0xffc870, 0.8, { alpha: 0.85 });
    this.prop('lamp', 620, 160, [4, 3]);
    this.light(620, 121, 0xffc870, 0.8, { alpha: 0.85 });
    this.npc('npc2', 520, 160, { kind: 'stand', face: 'up' });
    this.npc('npc6', 210, 172, { kind: 'wander', x0: 180, x1: 620, y0: 162, y1: 176, speed: 14 });

    // 내려가는 계단
    this.addInteract({
      x: 14, y: 168, r: 22, label: '계단으로 내려가기', use: async () => {
        await this.say('observatory.exit');
        const c = await this.ask(null, ['조금 더 볼래', '이제 내려가자']);
        if (c === 1) this.finish();
      },
    });
    const sign = this.add.text(14, 128, '‹', { fontFamily: 'Galmuri11', fontSize: '16px', color: '#f3e6cc' }).setOrigin(0.5).setDepth(D.FRONT);
    this.tweens.add({ targets: sign, x: 10, yoyo: true, repeat: -1, duration: 600 });
  }

  async story() {
    if (this.free) return;
    await wait(this, 800);
    await this.say('observatory.start');
  }

  private async railWatch(x: number) {
    this.busy = true;
    this.followFriend = false;
    await Promise.all([this.player.walkTo(x + 8, 160, 40), this.friend.walkTo(x - 8, 160, 40)]);
    this.player.face('up'); this.friend.face('up');
    await this.camTo(x, 70, 2, 3000);
    await this.say('observatory.rail');
    await wait(this, 2500);
    this.camBack(2200);
    await wait(this, 2200);
    this.followFriend = true;
    this.busy = false;
  }

  private async sitAndWatch(x: number, y: number) {
    await this.sitTogether(x, y, 'up');
    this.UI.toast('원하는 만큼 머물러도 괜찮아요 · E 로 일어나기', 3600);
    await new Promise<void>((res) => {
      const kb = this.input.keyboard!;
      const done = () => { kb.off('keydown-E', done); kb.off('keydown-SPACE', done); this.input.off('pointerdown', done); res(); };
      this.time.delayedCall(500, () => { kb.on('keydown-E', done); kb.on('keydown-SPACE', done); this.input.on('pointerdown', done); });
    });
    this.standUp();
  }

  tick(dt: number) {
    // 시간은 아주 천천히 흐른다 (노을 → 밤, 약 3분)
    if (this.tod.t < 3) this.tod.t = Math.min(3, this.tod.t + dt / 120000);
    const night = this.tod.night();
    for (const l of this.cityLights) {
      const target = night > l.th * 0.95 ? 1 : 0;
      const a = l.b.alpha + (target - l.b.alpha) * 0.04;
      l.b.setAlpha(a * (0.85 + Math.random() * 0.15));
    }
    this.river.tilePositionX += dt * 0.004;
    if (!this.lightsSaid && night > 0.45 && !this.busy && !this.UI.dialogueActive) {
      this.lightsSaid = true;
      this.say('observatory.lights');
      Save.setFlag('observatory-lights');
    }
  }
}
