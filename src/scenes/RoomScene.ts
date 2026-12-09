import Phaser from 'phaser';
import { ExploreScene } from './ExploreScene';
import { D } from '../core/constants';
import { buildSkyline } from '../art/buildingArt';
import { buildEiffel } from '../art/eiffelArt';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { wait } from '../core/util';
import { HIDDEN_LETTER } from '../data/letters';
import { showLetter } from '../components/dom';
import type { TrackId, AmbienceId } from '../data/audio';

const WARM = 0xffe6c8;
const WIN_X = 112, WIN_Y = 12, WIN_W = 64, WIN_H = 72;

/**
 * 숙소 — 밤 (Chapter 06 끝) / 마지막 아침 (짐 싸기, 숨겨진 편지)
 */
export class RoomScene extends ExploreScene {
  location = 'hotel';
  music: TrackId = 'room';
  ambience: AmbienceId = 'night';
  surface: 'wood' = 'wood';
  private mode: 'night' | 'final' = 'night';
  private packed = 0;
  private packTargets: Phaser.GameObjects.Image[] = [];
  private darkness!: Phaser.GameObjects.Rectangle;
  private towerLit!: Phaser.GameObjects.Image;
  private sparkDots: Phaser.GameObjects.Image[] = [];
  private lampGlow!: Phaser.GameObjects.Image;

  constructor() { super('Room'); }

  spawn() { return { x: 60, y: 156, face: 'right' as const }; }

  build() {
    this.worldW = 320;
    this.worldH = 180;
    this.mode = this.data0.mode === 'final' ? 'final' : 'night';
    this.tod.t = this.mode === 'final' ? 0.3 : 3;
    if (this.data0.tod) this.tod.t = { morning: 0.2, day: 1, sunset: 2, night: 3 }[this.data0.tod];
    this.packed = 0;
    this.packTargets = [];
    this.sparkDots = [];
    this.band = () => [134, 177];
    if (this.mode === 'final') { this.music = 'room'; this.ambience = 'street'; }

    // 창밖 풍경 (창문 영역에만 보이도록 벽이 앞을 가린다)
    this.starfield(30, 90);
    this.clouds(3, 20, 60, 0.05, 0.8);
    buildSkyline(this, 'roomView', 120, 40, 12, '#5a5272', '#ffd38a', 0.4);
    this.img('roomView', WIN_X - 20, WIN_Y + WIN_H + 2, D.FAR + 1).setOrigin(0, 1);
    this.litLayer(this.add.image(WIN_X - 20, WIN_Y + WIN_H + 2, 'roomView_lit').setOrigin(0, 1).setDepth(D.FAR + 1.5), 1);
    const info = buildEiffel(this, 'eiffelRoom', 54, 9);
    const ex = WIN_X + 42, ey = WIN_Y + WIN_H - 8;
    this.img('eiffelRoom', ex, ey, D.FAR).setOrigin(0.5, 1);
    this.towerLit = this.add.image(ex, ey, 'eiffelRoom_lit').setOrigin(0.5, 1).setDepth(D.FAR + 0.5);
    this.litLayer(this.towerLit, 1);
    info.sparks.forEach(([sx, sy], i) => {
      if (i % 2) return;
      const d = this.add.image(ex - info.w / 2 + sx, ey - info.h + sy, 'px').setDepth(D.FAR + 0.6).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      this.sparkDots.push(d);
    });

    // 방 (따뜻한 실내 조명 — 시간대 색에 물들지 않음)
    const I = (tex: string, x: number, y: number, depth: number) => this.add.image(x, y, tex).setDepth(depth).setTint(WARM);
    I('roomWall', 0, 0, D.BACK).setOrigin(0);
    this.add.tileSprite(0, 120, 320, 60, 'parquet').setOrigin(0).setDepth(D.GROUND).setTint(WARM);
    this.block(0, 110, 320, 22);
    // 침대는 벽 쪽에 붙이고, 앞으로 걸어서 지나갈 수 있는 통로를 남긴다
    const bed = I('bed', 238, 160, D.ACTORS + 160).setOrigin(0.5, 1);
    void bed;
    this.block(192, 140, 92, 20);
    I('nightstand', 300, 150, D.ACTORS + 150).setOrigin(0.5, 1);
    this.block(291, 140, 18, 10);
    const suitcase = I('suitcaseOpen', 70, 176, D.ACTORS + 176).setOrigin(0.5, 1);
    this.block(58, 166, 26, 10);
    // 스탠드 불빛
    this.lampGlow = this.add.image(300, 112, 'glowSoft').setDepth(D.LIGHTS).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb860).setScale(1.6, 1.3).setAlpha(this.mode === 'night' ? 0.55 : 0.15);
    this.add.image(144, 60, 'glowSoft').setDepth(D.LIGHTS).setBlendMode(Phaser.BlendModes.ADD).setTint(this.mode === 'night' ? 0x6f8fbf : 0xfff0d0).setScale(1.4, 1.2).setAlpha(0.25);

    this.darkness = this.add.rectangle(0, 0, 320, 180, 0x05040a).setOrigin(0).setDepth(D.FX).setAlpha(0);

    // 창문
    this.addInteract({
      x: 144, y: 134, r: 26, label: '창밖 보기',
      use: async () => {
        this.busy = true;
        await Promise.all([this.player.walkTo(150, 134, 40), this.friend.walkTo(132, 136, 40)]);
        this.player.face('up'); this.friend.face('up');
        await this.say(this.mode === 'night' ? 'room.window' : [{ who: 'narration', text: '아침 햇살에 지붕들이 반짝인다. 마지막으로 눈에 담아 두었다.' }]);
        this.busy = false;
      },
    });

    if (this.mode === 'night') {
      this.addInteract({
        x: 238, y: 168, r: 34, label: '이제 잘까?',
        use: () => this.sleep(),
      });
      this.addInteract({ x: 70, y: 176, r: 24, label: '캐리어', use: () => this.say([{ who: 'narration', text: '오늘 산 것들로 캐리어가 조금 더 빵빵해졌다.' }]) });
    } else {
      // 짐 챙기기: 세 가지
      // [아이콘, 놓인 위치 x/y, 챙기러 서는 위치 x/y, 이름]
      const things: [string, number, number, number, number, string][] = [
        ['icon-postcard', 300, 104, 300, 164, '엽서와 기념품'],
        ['icon-photo', 262, 124, 262, 168, '사진과 영수증'],
        ['icon-hud-camera', 160, 166, 160, 170, '카메라'],
      ];
      things.forEach(([tex, x, y, ix, iy, label]) => {
        const icon = this.textures.exists(tex) ? tex : 'sparkle';
        const im = this.add.image(x, y, icon).setDepth(D.ACTORS + iy - 6).setScale(0.75);
        this.tweens.add({ targets: im, y: y - 2, yoyo: true, repeat: -1, duration: 900 });
        this.packTargets.push(im);
        this.addInteract({
          x: ix, y: iy, r: 26, headY: iy - y + 14, label: `${label} 챙기기`, cond: () => im.visible,
          use: () => this.pack(im, suitcase),
        });
      });
      // 베개 밑 편지
      this.addInteract({
        x: 212, y: 168, r: 28, headY: 46, label: '베개 밑에 뭔가…',
        cond: () => this.packed >= 3 && !Save.hasItem('hidden-letter'),
        use: async () => {
          await this.say('room.letter');
          await showLetter(HIDDEN_LETTER.title, HIDDEN_LETTER.body);
          await this.collect('hidden-letter');
        },
      });
      // 문
      this.addInteract({
        x: 16, y: 140, r: 24, label: '방을 나서기',
        use: async () => {
          if (this.packed < 3 && !this.free) { await this.say([{ who: 'friend', text: '아직 덜 챙겼어! 두고 가면 안 돼.' }]); return; }
          Audio2.sfx('door', { vol: 0.5 });
          this.finish();
        },
      });
    }
  }

  async story() {
    if (this.free) return;
    await wait(this, 800);
    if (this.mode === 'night') {
      await this.sitTogether(238, 165, 'down', 18);
      await this.say('room.night');
      this.standUp();
    } else {
      await this.say('room.final-start');
      this.UI.toast('방 안의 짐 세 가지를 챙겨 주세요', 3000);
    }
  }

  private async pack(im: Phaser.GameObjects.Image, suitcase: Phaser.GameObjects.Image) {
    this.busy = true;
    Audio2.sfx('item', { vol: 0.4 });
    this.tweens.killTweensOf(im);
    await new Promise<void>((res) => this.tweens.add({ targets: im, x: suitcase.x, y: suitcase.y - 14, scale: 0.3, duration: 700, ease: 'Sine.in', onComplete: () => { im.setVisible(false); res(); } }));
    this.packed++;
    this.busy = false;
    if (this.packed === 1) await this.say('room.pack');
    if (this.packed >= 3) {
      await this.say('room.pack-done');
      if (!Save.hasItem('hidden-letter')) {
        const sp = this.add.sprite(212, 130, 'sparkle').setDepth(D.ACTORS + 200).play('sparkle-loop');
        this.time.delayedCall(30000, () => sp.destroy());
        await wait(this, 600);
        await this.say([{ who: 'friend', text: '어? 베개 쪽에 뭐가 반짝이는데?' }]);
      }
    }
  }

  private async sleep() {
    const c = await this.ask('오늘은 여기까지 할까?', ['조금만 더 이야기하자', '불 끄고 눕기']);
    if (c === 0) { await this.say('room.talk'); return; }
    this.busy = true;
    await this.sitTogether(238, 165, 'down', 18);
    this.UI.setHud(false);
    Audio2.sfx('blip', { vol: 0.3 });
    this.tweens.add({ targets: this.lampGlow, alpha: 0, duration: 400 });
    this.tweens.add({ targets: this.darkness, alpha: 0.6, duration: 600 });
    await wait(this, 1200);
    await this.say('room.sleep');
    await wait(this, 800);
    this.finish();
  }

  applyTime(force: boolean) {
    super.applyTime(force);
    this.player?.setTint(WARM);
    this.friend?.setTint(WARM);
  }

  tick() {
    const n = this.tod.night();
    const t = this.time.now;
    const sparkle = n > 0.8 && Math.floor(t / 8000) % 3 === 0; // 정각마다 반짝이듯 주기적으로
    for (const d of this.sparkDots) d.setAlpha(sparkle && Math.random() > 0.5 ? 1 : 0);
  }
}
