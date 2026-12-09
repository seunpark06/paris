import Phaser from 'phaser';
import { ExploreScene } from './ExploreScene';
import { D } from '../core/constants';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { wait } from '../core/util';
import type { TrackId, AmbienceId } from '../data/audio';

/** Chapter 01 · 파리로 떠나는 날 (mode: depart) / Final · 돌아가는 공항 (mode: return) */
export class AirportScene extends ExploreScene {
  location = 'airport';
  music: TrackId = 'airport';
  ambience: AmbienceId = 'airport';
  surface: 'stone' | 'tile' | 'wood' = 'tile';
  private hasPassport = false;
  private hasTicket = false;
  private bags: Phaser.GameObjects.Image[] = [];
  private staff!: Phaser.GameObjects.Sprite;
  private boardRow!: Phaser.GameObjects.Rectangle;

  constructor() { super('Airport'); }

  get returning() { return this.data0.mode === 'return'; }

  spawn() { return { x: 60, y: 156, face: 'right' as const }; }

  build() {
    this.worldW = 960;
    this.worldH = 180;
    this.tod.t = this.returning ? 1.4 : 0.35;
    if (this.data0.tod) this.tod.t = { morning: 0.2, day: 1, sunset: 2, night: 3 }[this.data0.tod];
    this.hasPassport = this.returning || this.free;
    this.hasTicket = this.returning || this.free || Save.hasItem('ticket') && Save.d.step > 0;
    this.band = () => [132, 174];
    this.bags = [];

    // 창밖: 하늘, 구름, 활주로, 비행기
    this.clouds(6, 96, 130, 0.3);
    const tarmac = this.add.rectangle(0, 76, 960, 16, 0x8a8f96).setOrigin(0).setScrollFactor(0.6, 1).setDepth(D.FAR);
    tarmac.setData('fill', 0x8a8f96);
    for (let i = 0; i < 4; i++) {
      const p = this.img('planeOutside', 120 + i * 260, 92, D.FAR + 1).setOrigin(0.5, 1).setScrollFactor(0.6, 1);
      if (i % 2) p.setFlipX(true);
    }
    const moving = this.img('planeOutside', -200, 60, D.FAR + 2).setScale(0.6).setScrollFactor(0.4, 1);
    this.tweens.add({ targets: moving, x: 1100, y: 30, duration: 26000, repeat: -1, delay: 4000 });
    this.light(400, 60, 0xffffff, 3, { nightOnly: false, alpha: 0.06, sf: 0.6 });

    // 실내 벽, 바닥
    this.img('airportWall', 0, 0, D.BACK).setOrigin(0);
    this.tile('airportFloor', 0, 120, 960, 60);
    const refl = this.add.rectangle(0, 120, 960, 8, 0xffffff, 0.08).setOrigin(0).setDepth(D.GROUND + 1);
    void refl;
    this.block(0, 110, 960, 20);

    // 출발 안내판
    this.img('departureBoard', 220, 36, D.BACK + 2).setOrigin(0.5, 0);
    this.boardRow = this.add.rectangle(180, 47, 80, 6, 0xffd86a, 0.0).setOrigin(0).setDepth(D.BACK + 3).setBlendMode(Phaser.BlendModes.ADD);
    this.time.addEvent({ delay: 3000, loop: true, callback: () => { this.tweens.add({ targets: this.boardRow, alpha: { from: 0.35, to: 0 }, duration: 600 }); Audio2.sfx('step', { vol: 0.15, surface: 'tile' }); } });
    this.addInteract({ x: 220, y: 136, r: 34, label: '출발 안내판', use: () => this.say('airport.board-departures') });

    // 체크인 카운터 & 직원
    this.prop('checkin', 420, 136, [70, 10]);
    this.staff = this.npc('npc4', 420, 118, { kind: 'stand', face: 'down' }).setDepth(D.ACTORS + 100);
    this.addInteract({ x: 420, y: 144, r: 34, label: '체크인 카운터', use: () => this.counter() });

    // 의자, 화분, 게이트
    this.prop('airportChairs', 120, 136, [64, 6]);
    this.prop('airportChairs', 640, 136, [64, 6]);
    this.prop('bigPlant', 300, 138, [12, 6]);
    this.prop('bigPlant', 560, 138, [12, 6]);
    this.prop('gateDesk', 870, 140, [40, 8]);
    this.addInteract({ x: 520, y: 138, r: 30, label: '창밖 바라보기', use: () => this.say('airport.window') });

    // 여권 (출발할 때만)
    if (!this.hasPassport) {
      const sp = this.add.sprite(110, 126, 'sparkle').setDepth(D.ACTORS + 140).play('sparkle-loop');
      const ic = this.add.image(110, 128, 'icon-passport').setScale(0.6).setDepth(D.ACTORS + 139);
      this.addInteract({
        x: 110, y: 142, r: 22, label: '여권', cond: () => !this.hasPassport,
        use: async () => { this.hasPassport = true; sp.destroy(); ic.destroy(); Audio2.sfx('item'); await this.say('airport.passport'); },
      });
    }
    this.addInteract({ x: 880, y: 152, r: 34, label: '탑승 게이트', use: () => this.gate() });

    // 여행객들
    this.npc('npc1', 300, 160, { kind: 'wander', x0: 160, x1: 800, y0: 150, y1: 172, speed: 26 });
    this.npc('npc3', 700, 150, { kind: 'wander', x0: 500, x1: 900, y0: 146, y1: 170 });
    this.npc('npc7', 650, 140, { kind: 'sit', face: 'down' });
    this.npc('npc8', 100, 140, { kind: 'sit', face: 'down' });

    // 캐리어
    this.bags.push(this.add.image(0, 0, 'suitcase').setOrigin(0.5, 1));
    this.bags.push(this.add.image(0, 0, 'suitcase2').setOrigin(0.5, 1));
    this.bags.forEach((b) => this.shade(b));
  }

  extraActors() { return { '직원': this.staff, '안내 방송': { x: 220, y: 70 } }; }

  async story() {
    if (this.free) return;
    await wait(this, 500);
    await this.say(this.returning ? 'airport.return-start' : 'airport.start');
  }

  private async counter() {
    if (this.returning || this.free) { await this.say([{ who: '직원', text: 'Bon voyage!' }]); return; }
    if (this.hasTicket) { await this.say([{ who: '직원', text: '탑승은 24번 게이트입니다.' }]); return; }
    if (!this.hasPassport) { await this.say('airport.counter-need-passport'); return; }
    await this.say('airport.ticket');
    this.hasTicket = true;
    await this.collect('ticket');
  }

  private async gate() {
    if (!this.hasTicket) { await this.say('airport.gate-locked'); return; }
    if (this.free) {
      const c = await this.ask('비행기를 타고 다른 곳으로 가 볼까요?', ['지도 열기', '조금 더 있을래']);
      if (c === 0) this.finish();
      return;
    }
    await this.say(this.returning ? 'airport.return-board' : 'airport.board');
    this.busy = true;
    this.followFriend = false;
    await Promise.all([this.player.walkTo(940, 152, 40), this.friend.walkTo(925, 156, 40)]);
    this.finish();
  }

  tick() {
    // 캐리어를 끌고 다닌다
    [this.player, this.friend].forEach((a, i) => {
      const b = this.bags[i];
      if (!b || !a) return;
      const dir = a.facing === 'left' ? 1 : a.facing === 'right' ? -1 : 0;
      b.setPosition(a.x + dir * 9 + (dir === 0 ? 8 : 0), a.y + (a.facing === 'up' ? -2 : 1));
      b.setDepth(a.depth + (a.facing === 'up' ? 0.1 : -0.1));
      b.setAngle(dir !== 0 && (a.pose === 'walk' || a.pose === 'run') ? dir * -8 : 0);
    });
  }
}
