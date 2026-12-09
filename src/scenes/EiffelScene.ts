import Phaser from 'phaser';
import { ExploreScene } from './ExploreScene';
import { D, ZOOM } from '../core/constants';
import { buildBuilding, buildSkyline } from '../art/buildingArt';
import { buildEiffel } from '../art/eiffelArt';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { clamp, wait } from '../core/util';
import type { TrackId, AmbienceId } from '../data/audio';

/** Chapter 02 · 반짝이던 에펠탑 */
export class EiffelScene extends ExploreScene {
  location = 'eiffel';
  music: TrackId = 'street';
  ambience: AmbienceId = 'street';
  private tower!: Phaser.GameObjects.Image;
  private towerLit!: Phaser.GameObjects.Image;
  private towerHalo!: Phaser.GameObjects.Image;
  private beam!: Phaser.GameObjects.Triangle;
  private sparkDots: Phaser.GameObjects.Image[] = [];
  private sparkleUntil = 0;
  private towerInfo!: { w: number; h: number; sparks: [number, number][]; beaconY: number };
  private watched = false;
  private readonly TX = 540; // 탑 위치(패럴랙스 기준)
  private readonly SF = 0.25;

  constructor() { super('Eiffel'); }

  spawn() { return { x: 40, y: 272, face: 'right' as const }; }

  build() {
    this.worldW = 1600;
    this.worldH = 300;
    this.tod.t = this.free ? this.tod.t : 2.0;
    if (this.data0.tod) this.tod.t = { morning: 0.2, day: 1, sunset: 2, night: 3 }[this.data0.tod];
    this.watched = Save.flag('eiffel-sparkle');
    this.sparkDots = [];
    this.band = (x) => (x < 560 ? [256, 292] : [258, 292]);

    this.starfield(70, 150);
    this.clouds(7, 90, 190, 0.18);
    this.birds(5, 140);

    // 원경
    buildSkyline(this, 'eiffelFar', 900, 80, 31, '#8a7f9a', '#ffd38a', 0.3);
    const far = this.img('eiffelFar', 0, 252, D.FAR, undefined, 0.5).setOrigin(0, 1).setScrollFactor(0.5, 1).setAlpha(0.9);
    const farLit = this.add.image(0, 252, 'eiffelFar_lit').setOrigin(0, 1).setScrollFactor(0.5, 1).setDepth(D.FAR + 0.5);
    this.litLayer(farLit, 0.8);
    void far;

    // 에펠탑 (먼 배경, 다가갈수록 커진다)
    this.towerInfo = buildEiffel(this, 'eiffelBig', 270, 3);
    this.tower = this.img('eiffelBig', this.TX, 254, D.FAR + 2).setOrigin(0.5, 1).setScrollFactor(this.SF, 1);
    this.towerLit = this.add.image(this.TX, 254, 'eiffelBig_lit').setOrigin(0.5, 1).setScrollFactor(this.SF, 1).setDepth(D.FAR + 3).setAlpha(0);
    this.towerHalo = this.add.image(this.TX, 150, 'glowSoft').setScrollFactor(this.SF, 1).setDepth(D.FAR + 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb860).setScale(2.2, 3.4).setAlpha(0);
    const { w, h, sparks, beaconY } = this.towerInfo;
    sparks.forEach(([sx, sy]) => {
      const d = this.add.image(this.TX - w / 2 + sx, 254 - h + sy, 'dot').setScrollFactor(this.SF, 1).setDepth(D.FAR + 4).setScale(0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      this.sparkDots.push(d);
    });
    this.beam = this.add.triangle(this.TX, 254 - h + beaconY, 0, 0, 260, -10, 260, 10, 0xfff2c0, 0.1).setOrigin(0, 0.5).setScrollFactor(this.SF, 1).setDepth(D.FAR + 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);

    // 공원 배경 나무 & 산울타리
    this.tile('hedge', 560, 236, 1040, 16, D.BACK - 1);
    for (let x = 600; x < 1580; x += 70) {
      const t = this.add.sprite(x + (x % 3) * 8, 252, 'tree').setOrigin(0.5, 1).setDepth(D.BACK).play({ key: 'tree-sway', startFrame: x % 3 });
      this.shade(t);
    }

    // 거리 건물들
    const row: [string, number, Parameters<typeof buildBuilding>[2]][] = [
      ['eb0', 0, { floors: 3, bays: 6, seed: 3, shop: 'cafe' }],
      ['eb1', 0, { floors: 2, bays: 4, seed: 6, shop: 'boulangerie' }],
      ['eb2', 0, { floors: 3, bays: 5, seed: 9, shop: 'none' }],
      ['eb3', 0, { floors: 2, bays: 4, seed: 12, shop: 'fleurs' }],
      ['eb4', 0, { floors: 3, bays: 5, seed: 15, shop: 'brasserie' }],
    ];
    let bx = -4;
    row.forEach(([key, , opt]) => {
      const { w: bw } = buildBuilding(this, key, opt);
      this.building(key, bx, 250);
      bx += bw - 1;
    });
    // 바닥
    this.tile('sidewalk', 0, 246, 562, 16);
    this.tile('cobble', 0, 262, 562, 38);
    this.tile('curb', 0, 261, 562, 2, D.GROUND + 1);
    this.tile('grass', 560, 246, 1040, 54);
    this.tile('gravel', 560, 258, 1040, 36, D.GROUND + 1);
    this.block(0, 240, 1600, 14);

    // 거리 소품
    const lamps = [70, 210, 350, 500, 660, 820, 980, 1140, 1300, 1460];
    lamps.forEach((x) => {
      const y = x < 560 ? 262 : 258;
      this.prop('lamp', x, y, [4, 3]);
      this.light(x, y - 39, 0xffc870, 0.8, { alpha: 0.9, flicker: 0.04 });
      this.light(x, y - 2, 0xffb060, 1.0, { alpha: 0.28 }).setScale(1.3, 0.35);
    });
    // 카페 테라스
    [[30, 258], [64, 258], [98, 258]].forEach(([x, y], i) => {
      this.prop('cafeSet', x, y, [26, 4]);
      if (i !== 1) this.npc('npc' + (i + 2), x - 10, y - 1, { kind: 'sit', face: 'right' });
    });
    this.add.particles(64 + 2, 249, 'dust', { lifespan: 1800, speedY: { min: -7, max: -4 }, speedX: { min: -1, max: 2 }, alpha: { start: 0.45, end: 0 }, scale: { start: 0.5, end: 1.1 }, frequency: 420 }).setDepth(D.ACTORS + 260);
    this.addInteract({ x: 64, y: 262, r: 26, label: '카페 테라스', use: () => this.say('eiffel.cafe') });

    this.prop('flowerStall', 395, 260, [48, 5]);
    this.addInteract({ x: 395, y: 264, r: 30, label: '꽃 가게', use: () => this.say('eiffel.flowers') });
    this.prop('morris', 280, 262, [12, 4]);
    this.prop('planter', 180, 258, [18, 4]);
    this.prop('planter', 460, 258, [18, 4]);
    this.prop('bench', 525, 262, [28, 4]);

    // 공원 소품
    this.prop('bench', 1000, 262, [28, 4]);
    this.prop('bench', 1240, 262, [28, 4]);
    this.addInteract({ x: 1000, y: 268, r: 24, label: '벤치에 함께 앉기', use: () => this.benchEvent(1000, 268) });
    this.addInteract({ x: 1240, y: 268, r: 24, label: '벤치에 함께 앉기', use: () => this.benchEvent(1240, 268) });

    // 사람들
    this.npc('npc0', 150, 270, { kind: 'wander', x0: 20, x1: 540, y0: 266, y1: 288 });
    this.npc('npc1', 330, 284, { kind: 'wander', x0: 200, x1: 540, y0: 270, y1: 290, speed: 18 });
    this.npc('npc5', 720, 276, { kind: 'wander', x0: 600, x1: 1100, y0: 266, y1: 290 });
    this.npc('npc6', 860, 248, { kind: 'sit', face: 'down' });
    this.npc('npc7', 876, 248, { kind: 'sit', face: 'down' });
    this.npc('npc8', 1340, 276, { kind: 'wander', x0: 1150, x1: 1560, y0: 268, y1: 290, speed: 16 });
    this.npc('npc9', 1420, 262, { kind: 'stand', face: 'up' });
    [[600, 276], [612, 280], [1080, 284]].forEach(([x, y]) => this.animProp('pigeon', x, y, [0, 0, 1, 0, 1, 0, 0, 0], 4));

    // 기념품 (반짝임)
    if (!Save.hasItem('mini-eiffel')) {
      const sp = this.add.sprite(1150, 272, 'sparkle').setDepth(D.ACTORS + 272).play('sparkle-loop');
      const gl = this.light(1150, 270, 0xfff0b0, 0.3, { nightOnly: false, alpha: 0.6 });
      const it = this.addInteract({
        x: 1150, y: 274, r: 18, label: '반짝이는 무언가',
        cond: () => !Save.hasItem('mini-eiffel'),
        use: async () => {
          this.player.faceToward(1150, 274);
          await this.say('eiffel.souvenir');
          await this.collect('mini-eiffel');
          sp.destroy(); gl.destroy();
          void it;
        },
      });
    }

    // 에펠탑 바라보기 지점
    this.addInteract({ x: 1470, y: 268, r: 34, label: '에펠탑 바라보기', cond: () => this.watched || this.free, use: () => this.watchEvent(true) });
    // 다음 이야기로
    this.addInteract({
      x: 1585, y: 272, r: 24, label: '오늘은 여기까지', use: async () => {
        if (!this.watched && !this.free) { await this.say('eiffel.exit-early'); return; }
        const c = await this.ask('오늘 밤은 여기까지 할까요?', ['응, 숙소로 가자', '조금 더 있을래']);
        if (c !== 0) return;
        if (!this.free) await this.say('eiffel.exit');
        this.finish();
      },
    });
    const arrow = this.add.text(1585, 240, '›', { fontFamily: 'Galmuri11', fontSize: '16px', color: '#f3e6cc' }).setOrigin(0.5).setDepth(D.FRONT);
    this.tweens.add({ targets: arrow, x: 1590, yoyo: true, repeat: -1, duration: 600 });

    this.leaves(1400);

    // 트리거
    this.addTrigger(600, 640, () => this.say('eiffel.first-sight'), { cond: () => !this.free });
    this.addTrigger(880, 920, () => this.say('eiffel.near'), { cond: () => !this.free });
    this.addTrigger(1380, 1600, () => this.watchEvent(false), { cond: () => !this.watched && !this.free });
  }

  extraActors() { return {}; }

  async story() {
    if (this.free) return;
    await wait(this, 600);
    await this.say('eiffel.start');
  }

  private async benchEvent(x: number, y: number) {
    await this.sitTogether(x, y - 2, 'down');
    await this.say('eiffel.bench');
    this.UI.toast('잠시 그대로 앉아 있어도 좋아요 · E 로 일어나기', 3600);
    await new Promise<void>((res) => {
      const check = () => {
        if (this.UI.dialogueActive) return;
        // 입력이 오면 일어난다
      };
      const kb = this.input.keyboard!;
      const done = () => { kb.off('keydown-E', done); kb.off('keydown-SPACE', done); this.input.off('pointerdown', done); res(); };
      this.time.delayedCall(400, () => { kb.on('keydown-E', done); kb.on('keydown-SPACE', done); this.input.on('pointerdown', done); });
      void check;
    });
    this.standUp();
  }

  /** 에펠탑 점등 & 반짝임 — 이 게임의 첫 번째 하이라이트 */
  private async watchEvent(repeat: boolean) {
    if (this.busy) return;
    this.busy = true;
    this.followFriend = false;
    const px = clamp(this.player.x, 1430, 1500);
    await Promise.all([this.player.walkTo(px + 8, 270, 44), this.friend.walkTo(px - 8, 271, 44)]);
    this.player.face('up'); this.friend.face('up');
    Audio2.playMusic('title', 4);
    const cam = this.cameras.main;
    await this.camTo(this.player.x - 40, 92, ZOOM, 4200);
    if (this.tod.t < 2.95) {
      await this.tweenTod(2.75, 2500);
      Audio2.sfx('candle', { vol: 0.6 });
      await this.tweenTod(3, 2500);
    }
    if (!repeat) await this.say('eiffel.watch');
    await wait(this, 700);
    this.startSparkle(11000);
    await wait(this, 2600);
    await this.camTo(this.player.x - 30, 186, ZOOM, 2600);
    if (!repeat) {
      await wait(this, 400);
      await this.say('eiffel.sparkle');
      this.watched = true;
      Save.setFlag('eiffel-sparkle');
    } else await wait(this, 7000);
    await wait(this, 1500);
    this.camBack(2200);
    await wait(this, 2300);
    Audio2.playMusic(this.music, 4);
    this.followFriend = true;
    this.busy = false;
    this.player.setPose('idle'); this.friend.setPose('idle');
    if (!repeat) this.time.delayedCall(800, () => this.UI.toast('사진을 남겨 볼까요?  C 키 또는 카메라 버튼', 4200));
  }

  private startSparkle(ms: number) {
    this.sparkleUntil = this.time.now + ms;
    Audio2.sfx('sparkle', { vol: 0.8 });
    this.time.delayedCall(ms * 0.45, () => Audio2.sfx('sparkle', { vol: 0.6 }));
  }

  tick() {
    // 탑 크기: 가까워질수록 웅장하게
    const p = clamp((this.player.x - 500) / 1000, 0, 1);
    const sc = 0.82 + p * 0.2;
    [this.tower, this.towerLit].forEach((o) => o.setScale(sc));
    // 탑 조명
    const night = this.tod.night();
    this.towerLit.setAlpha(night);
    this.towerHalo.setAlpha(night * 0.25).setScale(2.2 * sc, 3.4 * sc);
    this.beam.setAlpha(night * 0.9);
    this.beam.setScale(Math.sin(this.time.now / 1600), 1);
    const { w, h } = this.towerInfo;
    const sparkling = this.time.now < this.sparkleUntil;
    if (sparkling) {
      this.sparkDots.forEach((d) => {
        const [sx, sy] = d.getData('o') ?? [d.x - (this.TX - w / 2), d.y - (254 - h)];
        d.setData('o', [sx, sy]);
        d.setPosition(this.TX + (sx - w / 2) * sc, 254 - (h - sy) * sc);
        d.setAlpha(Math.random() < 0.2 ? 1 : 0);
      });
    } else if (this.sparkDots[0]?.alpha) this.sparkDots.forEach((d) => d.setAlpha(0));
    // 이야기 모드: 걸을수록 하늘이 어두워진다
    if (!this.free && !this.watched && !this.busy) {
      const target = 2.0 + clamp(this.player.x / 1400, 0, 1) * 0.62;
      if (target > this.tod.t) this.tod.t += Math.min(0.0015, target - this.tod.t);
    }
  }
}
