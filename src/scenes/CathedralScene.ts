import Phaser from 'phaser';
import { ExploreScene } from './ExploreScene';
import { D } from '../core/constants';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { wait } from '../core/util';
import { openWishPanel } from '../components/dom';
import type { TrackId, AmbienceId } from '../data/audio';

const RACK_X = 150;
const RACK_Y = 156;
/** 봉헌초 자리 (진열대 기준 상대 좌표) */
const SLOTS: [number, number][] = [];
for (let i = 0; i < 12; i++) SLOTS.push([-24 + i * 4.4, -20]);
for (let i = 0; i < 13; i++) SLOTS.push([-26 + i * 4.4, -12]);

/**
 * Chapter 05 · 우리의 소원
 * 조용한 성당. 햇빛이 스테인드글라스를 지나 바닥에 색으로 내려앉는다.
 * 촛불을 켤수록 주변이 밝아지고, 앞자리에 앉아 각자의 소원을 빈다.
 */
export class CathedralScene extends ExploreScene {
  location = 'cathedral';
  music: TrackId = 'cathedral';
  ambience: AmbienceId = 'cathedral';
  skyEnabled = false;
  private candles: { v: Phaser.GameObjects.Image; f: Phaser.GameObjects.Sprite; g: Phaser.GameObjects.Image }[] = [];
  private rackGlow!: Phaser.GameObjects.Image;
  private shafts: { g: Phaser.GameObjects.Graphics; base: number; ph: number }[] = [];
  private pools: { i: Phaser.GameObjects.Image; base: number; ph: number }[] = [];
  private lit = 0;
  private wished = false;
  private dim!: Phaser.GameObjects.Rectangle;

  constructor() { super('Cathedral'); }

  spawn() { return { x: 40, y: 170, face: 'right' as const }; }

  build() {
    this.worldW = 800;
    this.worldH = 200;
    this.surface = 'stone';
    this.tod.t = 2.5;
    this.candles = [];
    this.shafts = [];
    this.pools = [];
    this.wished = Save.flag('wished');
    this.band = () => [138, 194];

    // 배경 (어두운 천장 → 벽)
    this.add.rectangle(0, 0, 800, 200, 0x1c1820).setOrigin(0).setDepth(D.SKY);
    this.img('cathedralWall', 0, 0, D.BACK).setOrigin(0);
    // 제단 뒤 장미창 + 후광
    const rose = this.add.image(720, 6, 'roseWindow').setOrigin(0.5, 0).setDepth(D.BACK + 1);
    void rose;
    this.add.image(720, 44, 'glowSoft').setDepth(D.BACK + 2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xd98a9a).setScale(1.6).setAlpha(0.45);
    // 바닥
    this.tile('cathedralFloor', 0, 126, 800, 74);
    this.add.rectangle(0, 126, 800, 2, 0x5a4e4a).setOrigin(0).setDepth(D.GROUND + 1);
    this.block(0, 118, 800, 20);

    // 빛줄기 (측창 → 바닥) + 바닥에 내려앉은 색 빛
    const glassCols = [0xf2c85a, 0xd9798b, 0x6f8fbf, 0x8fb87a, 0xe8955a];
    for (let bx = 0; bx < 800; bx += 96) {
      const k = (bx / 96) | 0;
      const col = glassCols[k % glassCols.length];
      const g = this.add.graphics().setDepth(D.LIGHTS - 2).setBlendMode(Phaser.BlendModes.ADD);
      const x0 = bx + 40, y0 = 40, x1 = bx + 66;
      g.fillStyle(col, 1);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 12, y0); g.lineTo(x1 + 46, 176); g.lineTo(x1 + 8, 176); g.closePath(); g.fillPath();
      g.fillStyle(0xfff2d0, 1);
      g.beginPath(); g.moveTo(x0 + 3, y0); g.lineTo(x0 + 8, y0); g.lineTo(x1 + 32, 176); g.lineTo(x1 + 20, 176); g.closePath(); g.fillPath();
      this.shafts.push({ g, base: 0.13, ph: k * 1.3 });
      const pool = this.add.image(x1 + 27, 174, 'glowSoft').setDepth(D.GROUND + 2).setBlendMode(Phaser.BlendModes.ADD).setTint(col).setScale(0.9, 0.22);
      this.pools.push({ i: pool, base: 0.6, ph: k });
    }
    // 떠다니는 먼지
    this.add.particles(0, 0, 'dust', {
      x: { min: 0, max: 800 }, y: { min: 40, max: 180 }, lifespan: 7000, speedX: { min: -2, max: 3 }, speedY: { min: -3, max: 2 },
      alpha: { start: 0.5, end: 0 }, scale: { min: 0.3, max: 0.6 }, frequency: 220, blendMode: 'ADD',
    }).setDepth(D.LIGHTS - 1);

    // 제단
    this.prop('altar', 720, 146, [70, 10]);
    this.light(706, 126, 0xffc070, 0.5, { nightOnly: false, alpha: 0.7, flicker: 0.1 });
    this.light(734, 126, 0xffc070, 0.5, { nightOnly: false, alpha: 0.7, flicker: 0.1 });
    // 성모상 + 봉헌초
    this.prop('statue', 100, 148, [14, 6]);
    this.prop('candleRack', RACK_X, RACK_Y, [56, 6]);
    this.rackGlow = this.add.image(RACK_X, RACK_Y - 18, 'glowSoft').setDepth(D.LIGHTS).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb050).setScale(1.2, 0.9).setAlpha(0.2);
    // 이미 다른 사람들이 켜 둔 초 + 우리가 켰던 초(저장됨)
    const initial = 4 + Math.min(Save.d.candles, SLOTS.length - 4);
    for (let i = 0; i < initial; i++) this.addCandle(i, false);
    this.lit = Save.d.candles;
    this.addInteract({
      x: RACK_X, y: RACK_Y + 6, r: 30, label: '초에 불 켜기',
      use: () => this.lightCandle(),
    });

    // 신도석 (두 줄)
    const pewXs = [260, 330, 400, 470, 540, 610];
    pewXs.forEach((x) => {
      this.prop('pew', x, 158, [58, 6]);
      this.prop('pew', x, 190, [58, 6]);
    });
    // 소원을 비는 자리 (앞줄 오른쪽 끝)
    this.addInteract({
      x: 610, y: 166, r: 30, label: () => (this.wished ? '잠시 앉았다 가기' : '나란히 앉아 소원 빌기'),
      use: () => this.wishEvent(),
    });
    this.addInteract({ x: 400, y: 112 + 40, r: 22, label: '스테인드글라스 올려다보기', use: () => this.lookUp() });

    // 사람들 (조용히)
    this.npc('npc6', 330, 156, { kind: 'sit', face: 'up' });
    this.npc('npc3', 470, 188, { kind: 'sit', face: 'up' });
    this.npc('npc9', 680, 160, { kind: 'stand', face: 'up' });

    // 문 (입구)
    const door = this.add.rectangle(6, 92, 26, 36, 0x3a2a24).setOrigin(0, 0).setDepth(D.BACK + 3);
    this.add.rectangle(8, 94, 22, 34, 0x5a3e2c).setOrigin(0, 0).setDepth(D.BACK + 3);
    this.add.rectangle(18, 94, 2, 34, 0x3a2a24).setOrigin(0, 0).setDepth(D.BACK + 3);
    void door;
    this.light(19, 110, 0xfff0d0, 0.6, { nightOnly: false, alpha: 0.35 });
    this.addInteract({
      x: 18, y: 144, r: 24, label: '밖으로 나가기',
      use: async () => {
        if (!this.wished && !this.free) { await this.say('cathedral.exit-early'); return; }
        await this.say('cathedral.exit');
        Audio2.sfx('door', { vol: 0.5 });
        this.finish();
      },
    });

    // 소원 연출용 어둠
    this.dim = this.add.rectangle(0, 0, 800, 200, 0x0a0810).setOrigin(0).setDepth(D.LIGHTS - 3).setAlpha(0);

    this.addTrigger(250, 300, () => { if (!this.free) this.say('cathedral.glass'); });
    this.addTrigger(480, 540, () => { if (!this.free && !this.wished) this.say('cathedral.pew-invite'); }, { cond: () => !this.wished });
  }

  async story() {
    if (this.free) return;
    Audio2.sfx('door', { vol: 0.35 });
    await wait(this, 900);
    await this.say('cathedral.start');
  }

  private addCandle(i: number, anim: boolean) {
    const s = SLOTS[i % SLOTS.length];
    const x = Math.round(RACK_X + s[0]), y = Math.round(RACK_Y - 30 + 30 + s[1]);
    const v = this.add.image(x, y, 'votive').setOrigin(0.5, 1).setDepth(D.ACTORS + RACK_Y + 1);
    const f = this.add.sprite(x, y - 7, 'flame').setOrigin(0.5, 1).setDepth(D.ACTORS + RACK_Y + 2).setBlendMode(Phaser.BlendModes.ADD).play({ key: 'flame', startFrame: i % 3 });
    const g = this.add.image(x, y - 9, 'glow').setDepth(D.LIGHTS).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffa040).setScale(0.18).setAlpha(0.7);
    if (anim) {
      f.setScale(0.1);
      g.setAlpha(0);
      this.tweens.add({ targets: f, scale: 1, duration: 600, ease: 'Back.out' });
      this.tweens.add({ targets: g, alpha: 0.7, duration: 900 });
    }
    this.candles.push({ v, f, g });
    this.updateRackGlow();
  }

  private updateRackGlow() {
    const n = this.candles.length;
    const a = Math.min(0.85, 0.18 + n * 0.035);
    this.tweens.add({ targets: this.rackGlow, alpha: a, scaleX: 1.2 + n * 0.05, scaleY: 0.9 + n * 0.04, duration: 1200 });
  }

  private async lightCandle() {
    this.busy = true;
    this.player.faceToward(RACK_X, RACK_Y - 10);
    this.player.setPose('photo', 'up');
    await wait(this, 500);
    Audio2.sfx('candle', { vol: 0.6 });
    this.addCandle(this.candles.length, true);
    Save.d.candles++;
    Save.save();
    this.lit++;
    await wait(this, 700);
    this.player.setPose('idle', 'up');
    this.busy = false;
    if (!Save.hasItem('candle')) {
      await this.say('cathedral.candle-first');
      await this.collect('candle');
      if (!this.wished && !this.free) await this.say('cathedral.pew-invite');
    } else {
      await this.say('cathedral.candle-more');
      if (this.candles.length >= SLOTS.length) this.UI.toast('진열대가 촛불로 가득 찼어요');
    }
  }

  private async lookUp() {
    this.busy = true;
    this.player.face('up'); this.friend.face('up');
    await this.camTo(400, 70, 2, 2200);
    await this.say('cathedral.glass');
    this.camBack(1800);
    await wait(this, 1800);
    this.busy = false;
  }

  private async wishEvent() {
    await this.sitTogether(610, 168, 'up', 14);
    this.UI.setHud(false);
    this.UI.letterbox(true);
    await this.camTo(620, 120, 2, 2400);
    this.tweens.add({ targets: this.dim, alpha: 0.45, duration: 2500 });
    if (!this.wished || this.free) {
      await this.say('cathedral.wish');
      await wait(this, 1200);
      const text = await openWishPanel({
        title: '지금의 소원',
        desc: '그날 빌었던 소원은 마음속에 남겨 두고, 지금 빌고 싶은 소원을 적어 보세요. 이 글은 이 기기(브라우저)에만 저장되고 어디에도 전송되지 않아요.',
        placeholder: '여기에 적어 주세요…',
        ok: '마음에 담기',
        skip: '마음속으로만 빌기',
      });
      if (text) {
        Save.d.wishes.push({ text, time: Date.now() });
        Save.save();
        Audio2.sfx('sparkle', { vol: 0.4 });
        await this.UI.caption('소원은 일기장 맨 뒷장에 조용히 남겨 두었어요.', 2800, 300, 12);
      }
      Save.setFlag('wished');
      this.wished = true;
      this.tweens.add({ targets: this.dim, alpha: 0, duration: 2500 });
      await wait(this, 800);
      await this.say('cathedral.wish-after');
    } else {
      await this.UI.caption('…', 2400, 120, 16);
      this.tweens.add({ targets: this.dim, alpha: 0, duration: 2000 });
    }
    this.UI.letterbox(false);
    this.UI.setHud(true);
    this.camBack(1800);
    await wait(this, 1800);
    this.standUp();
  }

  tick() {
    const t = this.time.now / 1000;
    for (const s of this.shafts) s.g.setAlpha(s.base * (0.75 + 0.25 * Math.sin(t * 0.35 + s.ph)));
    for (const p of this.pools) p.i.setAlpha(p.base * (0.8 + 0.2 * Math.sin(t * 0.35 + p.ph)));
    const a = 0.94 + Math.random() * 0.06;
    this.rackGlow.setScale(this.rackGlow.scaleX, this.rackGlow.scaleY);
    this.candles.forEach((c, i) => { if (i % 3 === ((t * 4) | 0) % 3) c.g.setAlpha(0.6 * a + 0.1); });
  }
}
