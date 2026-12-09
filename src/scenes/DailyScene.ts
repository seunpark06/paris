import Phaser from 'phaser';
import { ExploreScene } from './ExploreScene';
import { D } from '../core/constants';
import { buildBuilding, buildingSize, buildSkyline } from '../art/buildingArt';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { rng, wait } from '../core/util';
import type { TrackId, AmbienceId } from '../data/audio';

const W = 1900;

const METRO_X = 760;
const ARRIVE_X = 1010;
const RAIN_X = 1460;

/**
 * Chapter 06 · 평범한 하루
 * 크루아상 아침 → 기념품 가게 → 메트로 → 길 잃은 골목 → 비 → 숙소.
 * 구간을 늘리고 싶다면 build() 의 shops 배열과 addInteract 를 추가하세요.
 */
export class DailyScene extends ExploreScene {
  location = 'cafe';
  music: TrackId = 'cafe';
  ambience: AmbienceId = 'street';
  private rain!: Phaser.GameObjects.Particles.ParticleEmitter;
  private splash!: Phaser.GameObjects.Particles.ParticleEmitter;
  private raining = false;
  private reflections: Phaser.GameObjects.Image[] = [];
  private wet!: Phaser.GameObjects.Rectangle;

  constructor() { super('Daily'); }

  spawn() { return { x: 40, y: 272, face: 'right' as const }; }

  build() {
    this.worldW = W;
    this.worldH = 300;
    this.tod.t = 0.35;
    if (this.data0.tod) this.tod.t = { morning: 0.2, day: 1, sunset: 2, night: 3 }[this.data0.tod];
    this.raining = false;
    this.reflections = [];
    this.band = () => [256, 292];

    this.starfield(60, 150);
    this.clouds(8, 80, 180, 0.2);
    this.birds(4, 150);
    buildSkyline(this, 'dailyFar', 1100, 90, 88, '#8f86a0', '#ffd38a', 0.3);
    this.img('dailyFar', 0, 250, D.FAR).setOrigin(0, 1).setScrollFactor(0.45, 1);
    this.litLayer(this.add.image(0, 250, 'dailyFar_lit').setOrigin(0, 1).setScrollFactor(0.45, 1).setDepth(D.FAR + 0.5), 0.7);

    // 건물들 (거리 끝까지 채우고, 마지막은 숙소)
    type BOpt = Parameters<typeof buildBuilding>[2];
    const fixed: BOpt[] = [
      { floors: 3, bays: 5, seed: 601, shop: 'boulangerie' },
      { floors: 2, bays: 5, seed: 607, shop: 'cafe', facade: '#eadcc6' },
      { floors: 2, bays: 4, seed: 613, shop: 'none' },
      { floors: 2, bays: 5, seed: 619, shop: 'souvenirs' },
      { floors: 2, bays: 4, seed: 625, shop: 'brasserie' },
    ];
    const hotelOpt: BOpt = { floors: 3, bays: 6, seed: 667, shop: 'hotel', facade: '#efe2cc' };
    const hotelW = buildingSize(hotelOpt).w;
    const rr = rng(66);
    const xs: number[] = [];
    let libX = 1240;
    let bx = -4;
    let i = 0;
    const facades = ['#efd9c0', '#e6d2b8', '#dcc8b0', '#f1e2c8', '#e8d0bc'];
    while (bx < W - hotelW + 4) {
      let opt: BOpt;
      if (i < fixed.length) opt = fixed[i];
      else {
        const alley = bx > ARRIVE_X - 60;
        const wantLib = alley && bx > 1160 && libX === 1240 && !xs.some(() => false);
        opt = {
          floors: 2 + (rr() > 0.5 ? 1 : 0), bays: 3 + Math.floor(rr() * 3), seed: 630 + i * 5,
          shop: wantLib ? 'librairie' : rr() > 0.6 ? (['creperie', 'fleurs', 'none'] as const)[i % 3] : 'none',
          ivy: alley && rr() > 0.4, facade: facades[i % facades.length],
        };
        if (wantLib) libX = bx + buildingSize(opt).w / 2 + 0.001;
      }
      const w = buildingSize(opt).w;
      if (bx + w > W - hotelW + 4 && i >= fixed.length) { opt = { ...opt, bays: Math.max(2, Math.floor((W - hotelW + 4 - bx - 8) / 14)) }; }
      const key = 'db' + i;
      buildBuilding(this, key, opt);
      this.building(key, bx, 250);
      xs.push(bx + buildingSize(opt).w / 2);
      bx += buildingSize(opt).w - 1;
      i++;
      if (buildingSize(opt).w < 30) break;
    }
    buildBuilding(this, 'dbHotel', hotelOpt);
    this.building('dbHotel', bx, 250);
    const hotelX = bx + hotelW / 2;

    this.tile('sidewalk', 0, 246, W, 16);
    this.tile('cobble', 0, 262, W, 38);
    this.tile('curb', 0, 261, W, 2, D.GROUND + 1);
    this.block(0, 240, W, 14);
    this.wet = this.add.rectangle(0, 246, W, 54, 0x30406a).setOrigin(0).setDepth(D.GROUND + 2).setAlpha(0).setBlendMode(Phaser.BlendModes.MULTIPLY);

    // 가로등 + 물웅덩이 반사
    for (let x = 90; x < W; x += 170) {
      this.prop('lamp', x, 262, [4, 3]);
      this.light(x, 223, 0xffc870, 0.8, { alpha: 0.9, flicker: 0.04 });
      this.light(x, 260, 0xffb060, 1.0, { alpha: 0.28 }).setScale(1.3, 0.35);
    }
    [[1500, 282], [1610, 274], [1700, 288], [1790, 278], [1250, 284]].forEach(([px, py]) => {
      this.img('puddle', px, py, D.GROUND + 3).setOrigin(0.5);
      const rf = this.add.image(px, py, 'glowSoft').setDepth(D.GROUND + 4).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc070).setScale(0.35, 0.08).setAlpha(0);
      this.reflections.push(rf);
    });

    // ── 아침 카페: 크루아상 + 커피
    const cafeX = xs[1];
    [[cafeX - 34, 258], [cafeX, 258], [cafeX + 34, 258]].forEach(([x, y], i) => {
      this.prop('cafeSet', x, y, [26, 4]);
      if (i === 2) this.npc('npc4', x - 10, y - 1, { kind: 'sit', face: 'right' });
    });
    this.add.particles(cafeX + 2, 249, 'dust', { lifespan: 1800, speedY: { min: -7, max: -4 }, speedX: { min: -1, max: 2 }, alpha: { start: 0.5, end: 0 }, scale: { start: 0.5, end: 1.2 }, frequency: 380 }).setDepth(D.ACTORS + 260);
    this.addInteract({
      x: xs[0], y: 258, r: 30, label: '빵집에서 크루아상 사기',
      use: async () => {
        await this.say('daily.croissant');
        await this.collect('croissant');
      },
    });
    this.addInteract({
      x: cafeX, y: 264, r: 28, label: '테라스에서 커피 한 잔',
      use: async () => {
        await this.sitTogether(cafeX, 266, 'down', 16);
        await this.say('daily.coffee');
        await wait(this, 1200);
        this.standUp();
      },
    });

    // ── 기념품 가게
    this.prop('postcardStand', xs[3] + 30, 260, [12, 4]);
    this.addInteract({ x: xs[3], y: 258, r: 34, label: '기념품 가게 구경', use: () => this.say('daily.souvenir') });
    this.npc('npc1', 520, 276, { kind: 'wander', x0: 300, x1: 700, y0: 266, y1: 290 });

    // ── 메트로
    this.prop('metroEntrance', METRO_X, 262, [40, 6]);
    this.addInteract({
      x: METRO_X, y: 268, r: 30, label: () => (Save.flag('metro-ridden') && !this.free ? '메트로 (이미 탔어요)' : '메트로 타기'),
      use: () => this.metroRide(),
    });
    // 메트로 이후 구간으로는 걸어서 갈 수 없음 (지하철로 이동)
    this.block(METRO_X + 60, 246, 6, 54);
    const sign = this.add.text(METRO_X + 50, 236, '…', { fontFamily: 'Galmuri11', fontSize: '10px', color: '#f3e6cc' }).setDepth(D.FRONT).setAlpha(0);
    void sign;
    // 공사 중 펜스 (경계 표시)
    const fence = this.add.graphics().setDepth(D.ACTORS + 300);
    fence.fillStyle(0xe8955a, 1); fence.fillRect(METRO_X + 58, 250, 10, 44);
    fence.fillStyle(0xfff8ec, 1); for (let y = 252; y < 292; y += 10) fence.fillRect(METRO_X + 58, y, 10, 4);

    // ── 길 잃은 골목
    this.addTrigger(ARRIVE_X + 120, ARRIVE_X + 180, () => { if (!this.free) this.say('daily.lost'); });
    this.animProp('cat', 1180, 262, [0, 1, 2, 1, 0, 3], 3);
    this.prop('planter', 1120, 258, [18, 4]);
    this.addInteract({
      x: libX, y: 258, r: 32, label: '골목 끝 작은 가게',
      use: async () => {
        await this.say('daily.receipt');
        await this.collect('receipt');
      },
    });
    this.npc('npc7', 1320, 280, { kind: 'wander', x0: 1100, x1: 1440, y0: 266, y1: 290, speed: 14 });

    // ── 비
    this.rain = this.add.particles(0, 0, 'rain', {
      x: { min: -40, max: 360 }, y: -10, lifespan: 900, speedY: { min: 230, max: 280 }, speedX: { min: -30, max: -20 },
      quantity: 5, frequency: 25, alpha: { start: 0.9, end: 0.5 },
    }).setScrollFactor(0).setDepth(D.WEATHER);
    this.rain.stop();
    this.splash = this.add.particles(0, 0, 'splash', {
      x: { min: 0, max: 320 }, y: { min: 128, max: 178 }, lifespan: 260, scale: { start: 0.6, end: 1 }, alpha: { start: 0.7, end: 0 }, quantity: 1, frequency: 40,
    }).setScrollFactor(0).setDepth(D.WEATHER - 1);
    this.splash.stop();
    this.addTrigger(RAIN_X, RAIN_X + 40, () => this.startRain(), { cond: () => !this.raining });

    // ── 숙소
    this.addInteract({
      x: hotelX, y: 258, r: 30, label: '숙소로 들어가기',
      use: async () => {
        await this.say('daily.hotel');
        Audio2.sfx('door', { vol: 0.5 });
        this.finish();
      },
    });
  }

  async story() {
    if (this.free) {
      if (this.data0.tod === 'night' || this.data0.tod === 'sunset') this.startRain(true);
      return;
    }
    await wait(this, 700);
    await this.say('daily.start');
  }

  private async metroRide() {
    if (this.free && Save.flag('metro-ridden') && this.player.x > METRO_X + 60) return;
    this.busy = true;
    await Promise.all([this.player.walkTo(METRO_X, 262, 46), this.friend.walkTo(METRO_X - 14, 264, 46)]);
    this.player.face('up'); this.friend.face('up');
    await this.say('daily.metro');
    this.UI.setHud(false);
    await this.UI.fadeOut(1000);
    Audio2.playAmbience('metro', 1);
    Audio2.sfx('train', { vol: 0.7 });
    await this.UI.caption('덜컹, 덜컹—', 2400, 170, 14);
    await this.UI.caption('창밖으로 어두운 터널이 지나간다.', 2600, 190, 12);
    if (!Save.hasItem('metro-ticket')) await this.collect('metro-ticket');
    Save.setFlag('metro-ridden');
    this.UI.toast('추억 앨범에 「메트로」 페이지가 열렸어요', 2600);
    // 도착: 처음 보는 동네
    this.player.setPosition(ARRIVE_X, 270);
    this.friend.setPosition(ARRIVE_X - 16, 272);
    this.trail = this.trail.map(() => ({ x: ARRIVE_X - 16, y: 272 }));
    this.cameras.main.centerOn(ARRIVE_X, 270 - this.followOffsetY);
    this.player.face('right'); this.friend.face('right');
    this.tod.t = Math.max(this.tod.t, 1.2);
    Audio2.playAmbience('street', 2);
    await wait(this, 400);
    await this.UI.fadeIn(1400);
    this.UI.setHud(true);
    this.busy = false;
    if (!this.free) await this.say('daily.metro-after');
  }

  private async startRain(quiet = false) {
    if (this.raining) return;
    this.raining = true;
    this.rain.start();
    this.splash.start();
    this.tweens.add({ targets: this.wet, alpha: 0.35, duration: 4000 });
    Audio2.playAmbience('rain', 3);
    if (!this.free) this.tweenTod(2.75, 9000);
    if (!quiet && !this.free) {
      this.followFriend = true;
      await this.say('daily.rain');
      this.UI.toast('Shift 로 뛸 수 있어요', 2200);
    }
  }

  tick() {
    // 오후로 갈수록 해가 기운다 (비가 오기 전까지)
    if (!this.free && !this.raining && this.player.x > ARRIVE_X) {
      const want = 1.2 + ((this.player.x - ARRIVE_X) / (RAIN_X - ARRIVE_X)) * 0.9;
      if (this.tod.t < want) this.tod.t += Math.min(want - this.tod.t, 0.002);
    }
    const n = this.tod.night();
    const wetA = this.raining ? 1 : 0;
    const t = this.time.now / 1000;
    this.reflections.forEach((r, i) => r.setAlpha((0.25 + n * 0.6) * wetA * (0.85 + 0.15 * Math.sin(t * 3 + i))));
  }
}
