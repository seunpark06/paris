import Phaser from 'phaser';
import { GAME_W, GAME_H, FONT, FONT_BOLD } from '../core/constants';
import { OverlayBase, paperTexture, stamp, INK } from './OverlayBase';
import { Px } from '../art/Px';
import { rng } from '../core/util';
import { LOCATIONS, type LocationDef } from '../data/locations';
import { Save } from '../systems/SaveSystem';
import { Flow } from '../systems/Flow';
import { Audio2 } from '../systems/AudioSystem';
import { TOD_LABEL, type TodName } from '../systems/TimeOfDay';

const MX = 80, MY = 34, MW = 480, MH = 300;
const ICON: Record<LocationDef['icon'], string> = {
  plane: 'icon-ticket', tower: 'icon-eiffel', view: 'icon-postcard', hill: 'icon-melody', church: 'icon-candle', cup: 'icon-croissant', bed: 'icon-letter',
};

/** 손으로 그린 듯한 빈티지 파리 지도 */
function drawMap(scene: Phaser.Scene) {
  if (scene.textures.exists('mapArt')) return;
  paperTexture(scene, 'mapPaperBase', MW, MH, 7, '#f1e2c4');
  const p = new Px(MW, MH);
  const r = rng(12);
  // 거리 (연한 잉크 선)
  for (let i = 0; i < 46; i++) {
    const x0 = r() * MW, y0 = r() * MH, a = r() * Math.PI, len = 30 + r() * 90;
    p.line(Math.round(x0), Math.round(y0), Math.round(x0 + Math.cos(a) * len), Math.round(y0 + Math.sin(a) * len), '#e0caa4');
  }
  // 공원
  [[96, 214, 26, 14], [210, 120, 20, 12], [360, 250, 18, 10], [140, 90, 14, 10]].forEach(([x, y, rx, ry]) => {
    p.ellipse(x, y, rx, ry, '#c9d0a0'); p.dither(x - rx, y - ry, rx * 2, ry * 2, '#b7c08c', 0.2);
  });
  // 센 강
  for (let x = -10; x < MW + 10; x += 1) {
    const y = 160 + Math.sin(x / 70) * 34 + Math.sin(x / 23) * 6 - (x > 300 ? (x - 300) * 0.25 : 0);
    p.r(x, Math.round(y) - 5, 1, 10, '#a9bcd0');
    p.p(x, Math.round(y) - 5, '#8aa0b8'); p.p(x, Math.round(y) + 4, '#8aa0b8');
    if (x % 9 === 0) p.r(x, Math.round(y), 3, 1, '#c4d2e0');
  }
  // 섬
  p.ellipse(318, 168, 14, 4, '#e8d6b0'); p.ellipse(346, 164, 8, 3, '#e8d6b0');
  // 언덕 (몽마르트르) 등고선
  for (let k = 0; k < 4; k++) {
    for (let a = 0; a < Math.PI * 2; a += 0.03) p.p(Math.round(268 + Math.cos(a) * (34 - k * 8)), Math.round(58 + Math.sin(a) * (16 - k * 4)), '#d4b88c');
  }
  // 나침반
  const cx = 440, cy = 260;
  p.line(cx, cy - 18, cx, cy + 18, INK); p.line(cx - 18, cy, cx + 18, cy, INK);
  p.line(cx - 6, cy - 6, cx + 6, cy + 6, '#8a7258'); p.line(cx - 6, cy + 6, cx + 6, cy - 6, '#8a7258');
  p.r(cx - 1, cy - 20, 3, 3, '#b84a46');
  // 테두리 장식
  p.r(8, 8, MW - 16, 1, '#8a7258'); p.r(8, MH - 9, MW - 16, 1, '#8a7258'); p.r(8, 8, 1, MH - 16, '#8a7258'); p.r(MW - 9, 8, 1, MH - 16, '#8a7258');
  p.r(11, 11, MW - 22, 1, '#b39a76'); p.r(11, MH - 12, MW - 22, 1, '#b39a76'); p.r(11, 11, 1, MH - 22, '#b39a76'); p.r(MW - 12, 11, 1, MH - 22, '#b39a76');
  p.toTexture(scene, 'mapArt');
}

export class MapOverlay extends OverlayBase {
  private markers: { loc: LocationDef; c: Phaser.GameObjects.Container }[] = [];
  private sel = 0;
  private info!: Phaser.GameObjects.Text;
  private picker: Phaser.GameObjects.Container | null = null;
  private pickerClose: (() => void) | null = null;

  constructor() { super('MapOverlay'); this.toggleKey = 'M'; }

  /** 자유 여행 중인지: 직접 지정했거나, 지금 열려 있는 장소가 자유 여행 모드일 때 */
  private get canTravel() {
    if (this.data0.free) return true;
    return this.scene.manager.getScenes(false).some((s) => (s as unknown as { free?: boolean }).free === true && (s.sys.isActive() || s.sys.isPaused()));
  }

  build() {
    this.markers = [];
    this.picker = null;
    drawMap(this);
    const R = this.root;
    R.add(this.add.image(MX, MY, 'mapPaperBase').setOrigin(0));
    R.add(this.add.image(MX, MY, 'mapArt').setOrigin(0));
    R.add(this.add.text(MX + 26, MY + 22, 'PARIS', { fontFamily: FONT_BOLD, fontSize: '20px', color: INK }));
    R.add(this.add.text(MX + 28, MY + 46, '우리가 걸었던 지도', { fontFamily: FONT, fontSize: '11px', color: '#7a5e48' }));
    R.add(this.add.text(MX + 402, MY + 280, 'N', { fontFamily: FONT_BOLD, fontSize: '9px', color: INK }).setOrigin(0.5).setY(MY + 232));
    R.add(this.add.text(MX + 300, MY + 186, 'la Seine', { fontFamily: FONT, fontSize: '9px', color: '#6f8fbf' }).setAngle(-8));

    // 방문한 곳을 이은 점선
    const order = ['airport', 'eiffel', 'observatory', 'montmartre', 'cathedral', 'cafe', 'hotel'];
    const g = this.add.graphics();
    R.add(g);
    const visited = order.map((id) => LOCATIONS.find((l) => l.id === id)!).filter((l) => Save.d.visited.includes(l.id));
    g.fillStyle(0xb84a46, 0.8);
    for (let i = 0; i < visited.length - 1; i++) {
      const a = visited[i], b = visited[i + 1];
      const d = Math.hypot(b.mapX - a.mapX, b.mapY - a.mapY);
      for (let s = 10; s < d - 10; s += 6) {
        const t = s / d;
        g.fillRect(MX + a.mapX + (b.mapX - a.mapX) * t, MY + a.mapY + (b.mapY - a.mapY) * t + Math.sin(t * Math.PI) * -10, 2, 2);
      }
    }

    LOCATIONS.forEach((loc, i) => {
      const seen = Save.d.visited.includes(loc.id);
      const c = this.add.container(MX + loc.mapX, MY + loc.mapY);
      const ring = this.add.circle(0, 0, 15, 0xf4d48a, 0).setStrokeStyle(1, 0x2a1d23, 0);
      const icon = this.add.image(0, -2, this.textures.exists(ICON[loc.icon]) ? ICON[loc.icon] : 'icon-photo').setScale(1.5).setAlpha(seen ? 1 : 0.35);
      const label = this.add.text(0, 16, loc.name, { fontFamily: FONT, fontSize: '11px', color: seen ? INK : '#9a8670' }).setOrigin(0.5, 0);
      c.add([ring, icon, label]);
      if (seen) c.add(stamp(this, 14, -12, 'VISITÉ', 0xb84a46, 13, -14 + (i % 3) * 8));
      const hit = this.add.zone(0, 4, 54, 46).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { this.sel = i; this.refresh(); });
      hit.on('pointerdown', () => { this.sel = i; this.refresh(); this.choose(); });
      c.add(hit);
      R.add(c);
      this.markers.push({ loc, c });
    });

    this.info = this.add.text(GAME_W / 2, MY + MH + 12, '', { fontFamily: FONT, fontSize: '11px', color: '#f3e6cc' }).setOrigin(0.5);
    R.add(this.info);
    const stamps = Save.d.visited.filter((v) => LOCATIONS.some((l) => l.id === v)).length;
    R.add(this.add.text(MX + MW - 22, MY + 24, `도장 ${stamps} / ${LOCATIONS.length}`, { fontFamily: FONT, fontSize: '11px', color: '#7a5e48' }).setOrigin(1, 0));
    if (this.canTravel) R.add(this.add.text(MX + 26, MY + MH - 30, '자유 여행 · 장소를 눌러 떠나요', { fontFamily: FONT, fontSize: '10px', color: '#b84a46' }));

    const kb = this.input.keyboard!;
    const nav = (d: number) => { if (this.picker) return; this.sel = (this.sel + d + this.markers.length) % this.markers.length; this.refresh(); Audio2.sfx('ui', { vol: 0.4 }); };
    kb.on('keydown-LEFT', () => nav(-1)); kb.on('keydown-A', () => nav(-1)); kb.on('keydown-UP', () => nav(-1)); kb.on('keydown-W', () => nav(-1));
    kb.on('keydown-RIGHT', () => nav(1)); kb.on('keydown-D', () => nav(1)); kb.on('keydown-DOWN', () => nav(1)); kb.on('keydown-S', () => nav(1));
    const ok = () => { if (!this.picker) this.choose(); };
    kb.on('keydown-ENTER', ok); kb.on('keydown-SPACE', ok); kb.on('keydown-E', ok);
    const cur = this.markers.findIndex((m) => this.scene.isPaused(m.loc.scene) || this.scene.isActive(m.loc.scene));
    this.sel = Math.max(0, cur);
    this.refresh();
  }

  private refresh() {
    this.markers.forEach((m, i) => {
      const on = i === this.sel;
      const ring = m.c.list[0] as Phaser.GameObjects.Arc;
      ring.setFillStyle(0xf4d48a, on ? 0.55 : 0).setStrokeStyle(1, 0x2a1d23, on ? 0.6 : 0);
      m.c.setScale(on ? 1.08 : 1);
    });
    const loc = this.markers[this.sel].loc;
    const seen = Save.d.visited.includes(loc.id);
    const real = loc.realName ? ` · ${loc.realName}` : '';
    this.info.setText(`${loc.name}${real}   —   ${seen ? '함께 다녀온 곳' : '아직 가 보지 않은 곳'}`);
  }

  private choose() {
    const loc = this.markers[this.sel].loc;
    if (!this.canTravel) {
      Audio2.sfx('blip', { vol: 0.3 });
      this.info.setText(`${loc.name} — 이야기를 끝까지 따라가면, 자유 여행으로 언제든 다시 올 수 있어요.`);
      return;
    }
    if (!loc.free) return;
    this.pickTime(loc);
  }

  private pickTime(loc: LocationDef) {
    const c = this.add.container(GAME_W / 2, GAME_H / 2);
    this.picker = c;
    const bg = this.add.rectangle(0, 0, 260, 132, 0xfbf3e1).setStrokeStyle(2, 0x2a1d23);
    const tape = this.add.image(0, -66, 'tapeRose').setAngle(-3).setScale(1.6, 1);
    const q = this.add.text(0, -42, `${loc.name}, 언제로 갈까?`, { fontFamily: FONT, fontSize: '13px', color: INK }).setOrigin(0.5);
    c.add([bg, tape, q]);
    const tods: TodName[] = ['morning', 'day', 'sunset', 'night'];
    const go = (tod: TodName) => {
      const data: Record<string, unknown> = { free: true, tod };
      if (loc.scene === 'Airport') data.mode = 'depart';
      if (loc.scene === 'Room') data.mode = tod === 'morning' || tod === 'day' ? 'final' : 'night';
      Audio2.sfx('whoosh', { vol: 0.4 });
      this.closing = true;
      Flow.travel(this, loc.scene, data);
    };
    tods.forEach((t, i) => {
      const b = this.add.text(-90 + i * 60, 0, TOD_LABEL[t], { fontFamily: FONT, fontSize: '12px', color: INK, backgroundColor: '#f3e6cc', padding: { x: 8, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => b.setStyle({ backgroundColor: '#f4d48a' }));
      b.on('pointerout', () => b.setStyle({ backgroundColor: '#f3e6cc' }));
      b.on('pointerdown', () => go(t));
      c.add(b);
    });
    const hint = this.add.text(0, 30, '1 아침 · 2 낮 · 3 노을 · 4 밤', { fontFamily: FONT, fontSize: '9px', color: '#8a7258' }).setOrigin(0.5);
    const cancel = this.add.text(0, 50, '다른 곳 고르기', { fontFamily: FONT, fontSize: '11px', color: '#7a5e48' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    cancel.on('pointerdown', () => close());
    c.add([hint, cancel]);
    const kb = this.input.keyboard!;
    const keys: [string, TodName][] = [['ONE', 'morning'], ['TWO', 'day'], ['THREE', 'sunset'], ['FOUR', 'night']];
    const handlers = keys.map(([k, t]) => { const h = () => go(t); kb.on('keydown-' + k, h); return [k, h] as const; });
    const close = () => { handlers.forEach(([k, h]) => kb.off('keydown-' + k, h)); c.destroy(); this.picker = null; this.pickerClose = null; };
    this.pickerClose = close;
  }

  close() {
    if (this.pickerClose) { this.pickerClose(); return; }
    super.close();
  }
}
