import Phaser from 'phaser';
import { ExploreScene } from './ExploreScene';
import { D } from '../core/constants';
import { buildBuilding, buildingSize, buildSkyline } from '../art/buildingArt';
import { Px, P } from '../art/Px';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { clamp, rng, wait } from '../core/util';
import { MEDIA } from '../data/media';
import { playVideo } from '../components/dom';
import type { TrackId, AmbienceId } from '../data/audio';

const W = 1500;
const H = 320;
const SLOPE_END = 520;
const STAIR_END = 720;
const PLAZA_Y = 136;
const BASE_Y = 266;
const MID_Y = 196;
const BUSKER_X = 1250;

/** 지면(건물이 서는 뒤쪽 경계)의 y */
function groundY(x: number) {
  if (x <= SLOPE_END) return BASE_Y - (x / SLOPE_END) * (BASE_Y - MID_Y);
  if (x <= STAIR_END) {
    const step = Math.floor((x - SLOPE_END) / 10);
    const steps = (STAIR_END - SLOPE_END) / 10;
    return MID_Y - (step / steps) * (MID_Y - PLAZA_Y);
  }
  return PLAZA_Y;
}
/** 걸을 수 있는 길의 폭 (광장은 넓다) */
function depthAt(x: number) {
  if (x <= STAIR_END - 20) return 34;
  if (x >= STAIR_END + 40) return 74;
  return 34 + ((x - STAIR_END + 20) / 60) * 40;
}
/** 부드러운 이동용 (계단은 경사로처럼 걷는다) */
function walkY(x: number) {
  if (x <= SLOPE_END) return BASE_Y - (x / SLOPE_END) * (BASE_Y - MID_Y);
  if (x <= STAIR_END) return MID_Y - ((x - SLOPE_END) / (STAIR_END - SLOPE_END)) * (MID_Y - PLAZA_Y);
  return PLAZA_Y;
}

/**
 * Chapter 04 · 몽마르트르의 노래
 * 언덕길 → 돌계단 → 화가들의 광장. 위로 오를수록 기타 소리가 커진다.
 */
export class MontmartreScene extends ExploreScene {
  location = 'montmartre';
  music: TrackId = 'busking';
  ambience: AmbienceId = 'street';
  private busker!: Phaser.GameObjects.Sprite;
  private notes!: Phaser.GameObjects.Particles.ParticleEmitter;
  private listening = false;
  private swayers: Phaser.GameObjects.Sprite[] = [];
  private spatialAt = 0;
  private stringBulbs: { img: Phaser.GameObjects.Image; ph: number }[] = [];

  constructor() { super('Montmartre'); }

  spawn() { return { x: 30, y: walkY(30) + 18, face: 'right' as const }; }

  build() {
    this.worldW = W;
    this.worldH = H;
    this.tod.t = 2.15;
    if (this.data0.tod) this.tod.t = { morning: 0.2, day: 1, sunset: 2, night: 3 }[this.data0.tod];
    this.listening = false;
    this.swayers = [];
    this.stringBulbs = [];
    this.spatialAt = 0;
    this.band = (x) => { const g = walkY(x); return [g + 8, g + depthAt(x)]; };
    this.cameraLerp = 0.08;
    this.followOffsetY = 34;

    this.starfield(80, 200);
    this.clouds(7, 40, 160, 0.15);
    this.birds(4, 120);

    // 원경: 언덕 아래 펼쳐진 도시
    buildSkyline(this, 'mmFar', 1000, 60, 71, '#9a8aa8', '#ffd890', 0.3);
    const far = this.img('mmFar', 0, 236, D.FAR).setOrigin(0, 1).setScrollFactor(0.3, 0.6);
    void far;
    this.litLayer(this.add.image(0, 236, 'mmFar_lit').setOrigin(0, 1).setScrollFactor(0.3, 0.6).setDepth(D.FAR + 0.5), 0.6);

    // 언덕 꼭대기의 하얀 성당 (광장 뒤편, 멀리)
    this.basilica();

    // 건물: 경사를 따라 계단식으로
    const r = rng(404);
    const facades = ['#efd9c0', '#e6c8b4', '#f1e2c8', '#d9c4a8', '#ecd0c0', '#e2d6bc'];
    const shops: NonNullable<Parameters<typeof buildBuilding>[2]['shop']>[] = ['creperie', 'none', 'librairie', 'none', 'cafe', 'souvenirs', 'none', 'fleurs'];
    let x = -6;
    let i = 0;
    while (x < 1090) {
      const inPlaza = x > STAIR_END - 20;
      const bays = 3 + Math.floor(r() * 3);
      const opt = {
        floors: inPlaza ? 2 : 1 + Math.floor(r() * 2), bays, seed: 400 + i * 7,
        facade: facades[i % facades.length], shop: inPlaza ? (['cafe', 'creperie', 'souvenirs', 'none', 'brasserie'] as const)[i % 5] : shops[i % shops.length],
        roof: (r() > 0.4 ? 'tile' : 'mansard') as 'tile' | 'mansard', ivy: r() > 0.55, shutters: r() > 0.5 ? '#5f7d4e' : '#3a4d73',
      };
      const key = 'mmb' + i;
      const { w } = buildingSize(opt);
      buildBuilding(this, key, opt);
      const gy = Math.max(groundY(x), groundY(x + w)) + 2;
      this.building(key, x, gy, D.BACK + (inPlaza ? 0 : i * 0.01));
      x += w - 1;
      i++;
    }

    // 지면 (경사 돌길 + 계단 + 광장)
    this.groundTexture();
    this.add.image(0, 0, 'mmGround').setOrigin(0).setDepth(D.GROUND).setName('ground');
    this.shade(this.children.getByName('ground') as Phaser.GameObjects.Image);
    // 위쪽 경계 (건물 쪽)
    for (let bx = 0; bx < W; bx += 10) this.block(bx, groundY(bx + 5) - 20, 10, 22);

    // 계단 난간
    const rail = new Px(STAIR_END - SLOPE_END + 20, 80);
    const rx0 = 0;
    for (let s = 0; s <= 20; s += 2) {
      const px = rx0 + s * 10, py = 70 - s * ((MID_Y - PLAZA_Y) / 20);
      rail.r(px + 4, Math.round(py) - 14, 2, 14, '#2a2430');
    }
    for (let t = 0; t <= 200; t++) {
      const px = rx0 + t + 4, py = 70 - (t / 10) * ((MID_Y - PLAZA_Y) / 20) - 14;
      rail.r(px, Math.round(py), 2, 2, '#3a3440');
      if (t % 3 === 0) rail.p(px, Math.round(py), '#5a5260');
    }
    rail.toTexture(this, 'mmRail');
    this.img('mmRail', SLOPE_END, MID_Y + 30 - 70, D.ACTORS + MID_Y + 30).setOrigin(0, 0);

    // 가로등
    [80, 300, 470, 620, 780, 980, 1180, 1420].forEach((lx) => {
      const ly = walkY(lx) + (lx < STAIR_END && lx > SLOPE_END ? 36 : 10);
      this.prop('lamp', lx, ly, [4, 3]);
      this.light(lx, ly - 39, 0xffc870, 0.85, { alpha: 0.9, flicker: 0.05 });
      this.light(lx, ly - 2, 0xffb060, 1.0, { alpha: 0.25 }).setScale(1.3, 0.35);
    });

    // 경사길 소품
    this.prop('planter', 180, walkY(180) + 10, [18, 4]);
    this.animProp('cat', 372, walkY(372) + 10, [0, 1, 2, 1, 0, 3], 3);
    this.prop('bench', 420, walkY(420) + 34, [28, 4]);
    this.npc('npc3', 250, walkY(250) + 22, { kind: 'wander', x0: 60, x1: 500, speed: 12 });

    // 광장: 나무, 화가들, 빨간 파라솔 카페, 줄 전구
    for (let tx = 760; tx < W; tx += 120) {
      const t = this.add.sprite(tx, PLAZA_Y + 8, 'tree').setOrigin(0.5, 1).setDepth(D.ACTORS + PLAZA_Y + 8).play({ key: 'tree-sway', startFrame: Math.floor(tx / 120) % 3 });
      this.shade(t);
      this.block(tx - 4, PLAZA_Y + 4, 8, 4);
    }
    const painters: [number, number, string][] = [[830, 168, 'npc4'], [920, 176, 'npc7'], [1040, 166, 'npc1']];
    painters.forEach(([px, py, sheet], k) => {
      this.prop('easel', px, py, [12, 3]);
      this.npc(sheet, px + 14, py + 1, { kind: 'stand', face: 'left' });
      if (k === 1) this.addInteract({ x: px + 4, y: py + 2, r: 24, label: '화가의 캔버스', use: () => this.say('montmartre.painter') });
    });
    this.addInteract({ x: 830, y: 170, r: 20, label: '그림 구경하기', use: () => this.say([{ who: 'narration', text: '물감 냄새. 붓끝에서 오늘의 노을이 태어나고 있다.' }]) });
    // 파라솔 카페
    const para = new Px(40, 30);
    para.ellipse(20, 8, 19, 6, '#b84a46'); para.r(1, 8, 38, 3, '#b84a46');
    for (let k = 0; k < 40; k += 8) para.r(k, 8, 4, 3, '#f3e6cc');
    para.r(19, 11, 2, 19, P.woodDark); para.outline('#2a1d23');
    para.toTexture(this, 'parasol');
    [[1110, 192], [1150, 200]].forEach(([cx, cy], k) => {
      this.prop('cafeSet', cx, cy, [26, 4]);
      this.prop('parasol', cx, cy - 4);
      this.npc('npc' + (5 + k), cx - 10, cy - 1, { kind: 'sway', face: 'right' });
    });
    // 줄 전구
    this.stringLights(740, 1480, 112);

    // 버스커
    this.busker = this.add.sprite(BUSKER_X, PLAZA_Y + 30, 'busker', 0).setOrigin(0.5, 1).setDepth(D.ACTORS + PLAZA_Y + 30).play('busker-play');
    this.shade(this.busker);
    const case_ = new Px(20, 8); case_.r(0, 2, 20, 6, '#2a1d23'); case_.r(1, 3, 18, 4, '#7a2f34'); case_.p(5, 4, P.gold); case_.p(12, 5, P.gold); case_.p(15, 4, '#e3a35e');
    case_.toTexture(this, 'guitarCase');
    this.img('guitarCase', BUSKER_X + 22, PLAZA_Y + 34, D.ACTORS + PLAZA_Y + 31).setOrigin(0.5, 1);
    this.light(BUSKER_X, PLAZA_Y + 10, 0xffc070, 1.2, { alpha: 0.35, nightOnly: false });
    this.block(BUSKER_X - 8, PLAZA_Y + 26, 16, 6);
    this.notes = this.add.particles(BUSKER_X + 4, PLAZA_Y + 4, 'note', {
      frame: [0, 1], lifespan: 3200, speedY: { min: -14, max: -8 }, speedX: { min: -6, max: 8 },
      alpha: { start: 0.9, end: 0 }, frequency: 1100, quantity: 1, rotate: { min: -15, max: 15 },
    }).setDepth(D.ACTORS + 400);
    // 관객
    const audience: [number, number, string, 'sit' | 'sway'][] = [
      [1200, 196, 'npc0', 'sit'], [1222, 200, 'npc2', 'sway'], [1290, 198, 'npc8', 'sit'], [1310, 192, 'npc9', 'sway'], [1340, 202, 'npc6', 'sway'],
    ];
    audience.forEach(([ax, ay, sheet, kind]) => {
      const n = this.npc(sheet, ax, ay, { kind, face: 'up' }) as unknown as Phaser.GameObjects.Sprite;
      if (kind === 'sway' && n) this.swayers.push(n);
    });
    this.addInteract({
      x: BUSKER_X, y: PLAZA_Y + 36, r: 26, label: '노래 듣기',
      use: () => this.listenEvent(),
    });
    // 멜로디 아이템은 노래를 다 들은 뒤 기타 케이스 옆에서
    this.addInteract({
      x: BUSKER_X + 22, y: PLAZA_Y + 36, r: 14, label: '기타 케이스',
      cond: () => Save.flag('busking-listened') && !Save.hasItem('melody'),
      use: async () => {
        await this.say([{ who: 'narration', text: '기타 케이스 안에 동전 하나를 넣었다. 연주자가 눈을 찡긋하며 고개를 끄덕인다.' }]);
        await this.collect('melody');
      },
    });

    // 광장 끝 — 다음 장소로
    this.addInteract({
      x: W - 14, y: PLAZA_Y + 22, r: 22, label: '언덕을 내려가기',
      use: async () => {
        if (!Save.flag('busking-listened') && !this.free) { await this.say('montmartre.exit-early'); return; }
        await this.say('montmartre.exit');
        this.finish();
      },
    });
    const arrow = this.add.text(W - 12, PLAZA_Y - 14, '›', { fontFamily: 'Galmuri11', fontSize: '16px', color: '#f3e6cc' }).setOrigin(0.5).setDepth(D.FRONT);
    this.tweens.add({ targets: arrow, x: W - 8, yoyo: true, repeat: -1, duration: 600 });

    // 트리거
    this.addTrigger(240, 300, () => { if (!this.free) this.say('montmartre.hear'); });
    this.addTrigger(1100, 1160, () => { if (!this.free) this.say('montmartre.find'); }, { cond: () => !Save.flag('busking-listened') });

    this.leaves(1400);
  }

  extraActors() { return { '연주자': this.busker }; }

  /** 언덕 위 하얀 돔 성당 실루엣 */
  private basilica() {
    const p = new Px(120, 90);
    const C = '#f3ede2', S = '#d8cfc0', S2 = '#c4b8a6';
    p.r(20, 50, 80, 40, C); p.r(20, 50, 6, 40, S); p.r(94, 50, 6, 40, S);
    p.disc(60, 38, 18, C); p.r(42, 38, 36, 14, C); p.disc(60, 38, 18, C); p.r(44, 34, 8, 18, S);
    p.r(57, 10, 6, 12, C); p.disc(60, 10, 4, C); p.r(59, 2, 2, 6, S2);
    p.disc(30, 46, 7, C); p.r(23, 46, 14, 6, C); p.disc(90, 46, 7, C); p.r(83, 46, 14, 6, C);
    p.r(28, 34, 4, 6, C); p.r(88, 34, 4, 6, C);
    p.r(102, 20, 10, 70, C); p.disc(107, 20, 5, C); p.r(106, 10, 2, 6, S2); p.r(102, 20, 3, 70, S);
    for (let k = 0; k < 7; k++) p.r(28 + k * 10, 62, 5, 10, S2);
    p.r(52, 70, 16, 20, S2); p.disc(60, 70, 8, S2);
    p.r(0, 86, 120, 4, '#b9ae9e');
    p.toTexture(this, 'basilica');
    // sf 0.8 → 화면상 약 x 1300 부근에 보이도록 보정
    this.img('basilica', 1110, PLAZA_Y - 6, D.FAR + 1).setOrigin(0.5, 1).setScrollFactor(0.8, 1).setScale(1.1);
    this.light(1110, PLAZA_Y - 70, 0xfff0d0, 3.2, { alpha: 0.25, sf: 0.8 });
    // 성당 앞 정원 (낮은 담 + 산울타리)
    this.tile('hedge', 1070, PLAZA_Y - 14, W - 1070, 16, D.BACK + 1);
  }

  private groundTexture() {
    const p = new Px(W, H);
    const base = '#a89580', dark = '#8a7866', light = '#c4b09a', moss = '#7f8a64';
    const r = rng(77);
    for (let x = 0; x < W; x++) {
      const g = Math.round(groundY(x));
      p.r(x, g, 1, H - g, base);
    }
    // 돌 (경사길/광장)
    for (let y = 128; y < H; y += 6) {
      const off = (y / 6) % 2 ? 0 : 4;
      for (let x = off; x < W; x += 8) {
        const g = groundY(x);
        if (y < g + 2) continue;
        if (x > SLOPE_END && x < STAIR_END) continue;
        p.r(x + 1, y + 1, 6, 4, r() > 0.5 ? light : '#b6a28c');
        p.hline(x + 1, x + 6, y + 5, dark);
        if (r() > 0.92) p.p(x + 2, y + 4, moss);
      }
    }
    // 계단 (밝은 디딤판 + 어두운 챌면)
    const steps = (STAIR_END - SLOPE_END) / 10;
    for (let s = 0; s < steps; s++) {
      const x0 = SLOPE_END + s * 10;
      const g = Math.round(groundY(x0));
      p.r(x0, g, 10, H - g, '#b8a48e');
      p.r(x0, g, 10, 2, '#d6c4aa');
      p.r(x0, g + 2, 1, H - g, '#8a7866');
      p.dither(x0, g + 3, 10, H - g - 3, '#a49078', 0.2, s);
      // 계단 앞면 디딤판 줄 (원근)
      for (let yy = g + 8; yy < H; yy += 8) p.hline(x0, x0 + 9, yy, '#9e8a74');
    }
    // 상단 경계: 보도 턱
    for (let x = 0; x < W; x++) {
      const g = Math.round(groundY(x));
      p.r(x, g, 1, 3, '#cdbba2');
      p.p(x, g + 3, dark);
    }
    this.retainingWall(p);
    p.toTexture(this, 'mmGround');
  }

  /** 길 아래쪽 옹벽 + 철제 난간: 언덕 위를 걷는 느낌 */
  private retainingWall(p: Px) {
    const r = rng(91);
    const fence = new Px(W, H);
    for (let x = 0; x < W; x++) {
      const wy = Math.round(walkY(x) + depthAt(x) + 10);
      p.r(x, wy, 1, H - wy, '#7d6c5c');
      p.r(x, wy, 1, 3, '#cdbba2');
      p.p(x, wy + 3, '#5e5044');
    }
    for (let x = 0; x < W; x += 14) {
      const wy = Math.round(walkY(x + 7) + depthAt(x + 7) + 10);
      for (let y = wy + 4, row = 0; y < H; y += 7, row++) {
        const ox = row % 2 ? 7 : 0;
        p.hline(x, x + 13, y + 6, '#66584a');
        p.vline(x + ox, y, y + 6, '#66584a');
        if (r() > 0.6) p.r(x + ox + 2, y + 1, 4, 2, '#8c7a68');
      }
      if (r() > 0.55) {
        const iw = 6 + Math.floor(r() * 10);
        for (let k = 0; k < iw; k++) {
          const len = 4 + Math.floor(r() * 14);
          for (let j = 0; j < len; j++) if (r() > 0.25) p.p(x + k, wy + 3 + j, j % 3 ? '#4f6a45' : '#6f8a5a');
        }
      }
      // 난간 기둥
      fence.r(x, wy - 11, 1, 11, '#2a2430');
      fence.p(x, wy - 12, '#4a4250');
    }
    for (let x = 0; x < W; x++) {
      const wy = Math.round(walkY(x) + depthAt(x) + 10);
      fence.p(x, wy - 11, '#2a2430');
      fence.p(x, wy - 5, '#3a3440');
    }
    fence.toTexture(this, 'mmFence');
    this.add.image(0, 0, 'mmFence').setOrigin(0).setDepth(D.ACTORS + H + 20).setName('fence');
    this.shade(this.children.getByName('fence') as Phaser.GameObjects.Image);
  }

  private stringLights(x0: number, x1: number, y: number) {
    const g = this.add.graphics().setDepth(D.FRONT - 1);
    const poles = [] as number[];
    for (let x = x0; x <= x1; x += 120) poles.push(x);
    for (let k = 0; k < poles.length - 1; k++) {
      const a = poles[k], b = poles[k + 1];
      g.lineStyle(1, 0x2a2430, 0.85);
      const pts: Phaser.Math.Vector2[] = [];
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const px = a + (b - a) * t, py = y + Math.sin(t * Math.PI) * 12;
        pts.push(new Phaser.Math.Vector2(px, py));
      }
      g.strokePoints(pts);
      for (let t = 0.1; t < 0.95; t += 0.125) {
        const px = Math.round(a + (b - a) * t), py = Math.round(y + Math.sin(t * Math.PI) * 12) + 2;
        const bulb = this.add.image(px, py, 'dot').setDepth(D.FRONT).setTint(0xffd890).setScale(0.6);
        const gl = this.light(px, py, 0xffc060, 0.28, { alpha: 0.8, flicker: 0.08 });
        void gl;
        this.stringBulbs.push({ img: bulb, ph: Math.random() * 6 });
      }
    }
  }

  async story() {
    if (this.free) return;
    await wait(this, 700);
    if (!Save.flag('busking-listened')) await this.say('montmartre.start');
  }

  /** 계단 끝에 나란히 앉아 노래를 듣는다 */
  private async listenEvent() {
    if (this.listening) return;
    this.listening = true;
    const sx = BUSKER_X - 50, sy = PLAZA_Y + 46;
    await this.sitTogether(sx, sy, 'up', 14);
    this.UI.letterbox(true);
    this.UI.setHud(false);
    await this.camTo(sx + 20, sy - 40, 2, 2600);
    Audio2.setMusicSpatial(1, 0);
    this.notes.frequency = 380;
    // 두 사람도 음악에 맞춰 살짝 흔들린다
    const sw = this.tweens.add({ targets: [this.player, this.friend], angle: { from: -2.5, to: 2.5 }, yoyo: true, repeat: -1, duration: 1250, ease: 'Sine.inOut' });
    if (!this.free && !Save.flag('busking-listened')) this.tweenTod(Math.max(this.tod.t, 2.9), 26000);
    await this.say('montmartre.listen');
    await wait(this, 5000);
    await this.UI.caption('♪', 2600, 120, 20);
    const first = !Save.flag('busking-listened');
    Save.setFlag('busking-listened');
    await this.say('montmartre.listen-end');
    // 실제 영상이 연결돼 있으면 함께 보기
    const vid = MEDIA.find((m) => m.id === 'montmartre-video');
    if (vid?.src) {
      await this.say('montmartre.video-ask');
      const c = await this.ask(null, ['그날의 영상 보기', '지금은 이 순간만']);
      if (c === 0) {
        Audio2.setMusicSpatial(0.1, 0);
        await playVideo(vid.src, vid.title);
        Audio2.setMusicSpatial(1, 0);
      }
    }
    sw.stop();
    this.player.setAngle(0); this.friend.setAngle(0);
    this.notes.frequency = 1100;
    this.UI.letterbox(false);
    this.UI.setHud(true);
    this.camBack(1800);
    await wait(this, 1800);
    this.standUp();
    this.listening = false;
    if (first) {
      this.UI.toast('추억 앨범에 「그날의 버스킹」 페이지가 열렸어요', 3200);
      await wait(this, 1200);
      await this.say([{ who: 'friend', text: '저 사람한테 고맙다고 하고 싶다. 기타 케이스에 뭐라도 넣고 갈까?' }]);
    }
  }

  tick(dt: number) {
    // 거리감 있는 버스킹: 가까울수록 크게, 좌우로 들린다
    this.spatialAt -= dt;
    if (this.spatialAt <= 0 && !this.listening) {
      this.spatialAt = 120;
      const dx = BUSKER_X - this.player.x;
      const dy = (PLAZA_Y + 30 - this.player.y) * 1.5;
      const d = Math.hypot(dx, dy);
      const vol = clamp(1.05 - d / 760, 0.04, 1);
      Audio2.setMusicSpatial(vol * vol, clamp(dx / 320, -0.85, 0.85));
      Audio2.setAmbienceLevel(clamp(0.35 + d / 1600, 0.35, 1));
    }
    // 시간: 오를수록 노을이 깊어진다
    if (!this.free && !this.listening) {
      const want = 2.0 + clamp(this.player.x / W, 0, 1) * 0.5;
      if (this.tod.t < want) this.tod.t += Math.min(want - this.tod.t, dt / 20000);
    }
    const night = this.tod.night();
    const t = this.time.now / 1000;
    for (const b of this.stringBulbs) b.img.setAlpha(0.35 + night * 0.65 * (0.85 + 0.15 * Math.sin(t * 2 + b.ph)));
    // 관객 흔들림
    this.swayers.forEach((s, k) => s.setAngle(Math.sin(t * 2.5 + k) * 2));
  }
}
