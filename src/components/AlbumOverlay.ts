import Phaser from 'phaser';
import { GAME_W, GAME_H, FONT, FONT_BOLD } from '../core/constants';
import { OverlayBase, paperTexture, stamp, INK } from './OverlayBase';
import { Px } from '../art/Px';
import { assetUrl, rng } from '../core/util';
import { MEDIA, ALBUM_SECTIONS, type MediaEntry } from '../data/media';
import { LOCATION_MAP } from '../data/locations';
import { TRIP } from '../data/trip';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';
import { playVideo } from './dom';

const PW = 96, PH = 80;

interface Card {
  key: string;
  title: string;
  date: string;
  caption: string;
  locked: boolean;
  video?: string;
  isVideo: boolean;
  tex: string;
  hasReal: boolean;
}
interface Spread { kind: 'cover' | 'section'; title: string; stamp?: string; location?: string; cards: Card[]; note?: string }

/** 장소별 손그림 플레이스홀더 (실제 사진이 없을 때) */
function placeholders(scene: Phaser.Scene) {
  const types: MediaEntry['placeholder'][] = ['airport', 'eiffel', 'view', 'montmartre', 'cathedral', 'cafe', 'metro', 'room', 'street'];
  types.forEach((t, k) => {
    const key = 'ph-' + t;
    if (scene.textures.exists(key)) return;
    const p = new Px(PW, PH);
    const skies: Record<string, string[]> = {
      airport: ['#9cc3e0', '#cfe0ea', '#f3e6cc'], eiffel: ['#2c3462', '#7e5a74', '#e8955a'], view: ['#5e4e74', '#d9798b', '#f2b279'],
      montmartre: ['#3a3e6c', '#a8566a', '#f2b279'], cathedral: ['#2a2430', '#4a3f42', '#6e625a'], cafe: ['#cfe0ea', '#f3e6cc', '#f8efdc'],
      metro: ['#2a2430', '#3a3440', '#4a4250'], room: ['#4a3f42', '#6e4a3a', '#8a5a40'], street: ['#9cc3e0', '#e6d4b2', '#f3e6cc'],
    };
    p.vgrad(0, 0, PW, PH, skies[t]);
    const r = rng(k + 3);
    const ink = '#2a1d23';
    if (t === 'eiffel' || t === 'room' || t === 'view') {
      const cx = t === 'view' ? 70 : 48, base = t === 'view' ? 50 : 72, h = t === 'view' ? 30 : 60;
      for (let y = 0; y < h; y++) {
        const w = Math.max(1, Math.round(((y / h) ** 1.8) * (h * 0.42)));
        p.r(cx - w, base - h + y, 1, 1, '#3a3050'); p.r(cx + w, base - h + y, 1, 1, '#3a3050');
        if (y % 6 === 0) p.r(cx - w, base - h + y, w * 2 + 1, 1, '#3a3050');
      }
      p.r(cx - 1, base - h - 4, 2, 4, '#3a3050');
      if (t === 'eiffel') for (let i = 0; i < 14; i++) p.p(Math.round(cx - 12 + r() * 24), Math.round(base - h + r() * h), '#fff2c0');
    }
    if (t === 'view' || t === 'street' || t === 'montmartre') {
      for (let x = 0; x < PW; x += 8 + Math.floor(r() * 6)) {
        const bh = 14 + Math.floor(r() * 18);
        p.r(x, PH - bh, 10, bh, t === 'street' ? '#e8d6bc' : '#4e4866');
        p.r(x, PH - bh - 3, 10, 3, t === 'street' ? '#6a7a96' : '#3a3450');
        for (let wy = PH - bh + 3; wy < PH - 3; wy += 6) p.r(x + 3, wy, 2, 3, t === 'street' ? '#3a4d73' : '#ffd38a');
      }
    }
    if (t === 'montmartre') { p.disc(48, 30, 10, '#f3eee4'); p.r(36, 30, 24, 16, '#f3eee4'); p.r(47, 16, 2, 5, '#f3eee4'); }
    if (t === 'cathedral') {
      p.disc(48, 34, 22, ink);
      const cols = ['#d9798b', '#6f8fbf', '#f2c85a', '#8fb87a'];
      for (let a = 0; a < 16; a++) for (let rr = 4; rr < 21; rr += 4) {
        const ang = (a / 16) * Math.PI * 2;
        p.r(Math.round(48 + Math.cos(ang) * rr) - 1, Math.round(34 + Math.sin(ang) * rr) - 1, 3, 3, cols[(a + rr) % 4]);
      }
      p.r(30, 62, 36, 18, '#3a3034'); for (let i = 0; i < 6; i++) { p.r(34 + i * 5, 60, 2, 4, '#f3e6cc'); p.p(35 + i * 5, 58, '#f2a03a'); }
    }
    if (t === 'cafe') {
      p.r(34, 46, 28, 20, '#fff8ec'); p.r(62, 50, 5, 8, '#fff8ec'); p.r(36, 48, 24, 4, '#7a4a32'); p.r(28, 66, 40, 3, '#e8dcc4');
      for (let i = 0; i < 3; i++) for (let y = 0; y < 14; y++) p.p(40 + i * 7 + Math.round(Math.sin(y / 2 + i) * 2), 42 - y, '#e8dcc4');
    }
    if (t === 'metro') {
      p.r(20, 20, 56, 4, '#5f7d4e'); p.r(22, 24, 2, 56, '#5f7d4e'); p.r(72, 24, 2, 56, '#5f7d4e');
      p.disc(48, 14, 8, '#f2c85a'); p.r(44, 10, 2, 8, ink); p.r(50, 10, 2, 8, ink); p.r(46, 11, 4, 2, ink);
      for (let i = 0; i < 6; i++) p.r(8 + i * 14, 60, 8, 3, '#ffd38a');
    }
    if (t === 'airport') {
      p.r(30, 40, 40, 6, '#f3e6cc'); p.r(44, 30, 8, 26, '#f3e6cc'); p.r(66, 34, 4, 10, '#f3e6cc'); p.r(32, 42, 36, 1, '#d9798b');
      p.r(0, 70, PW, 10, '#8a8a96'); for (let x = 4; x < PW; x += 12) p.r(x, 74, 6, 1, '#f3e6cc');
    }
    if (t === 'room') { p.r(0, 0, PW, PH, null); p.r(14, 6, 2, 70, '#d9798b'); p.r(80, 6, 2, 70, '#d9798b'); }
    p.dither(0, 0, PW, PH, '#ffffff', 0.04, k);
    p.toTexture(scene, key);
  });
}

export class AlbumOverlay extends OverlayBase {
  private spreads: Spread[] = [];
  private page = 0;
  private book!: Phaser.GameObjects.Container;
  private zoom: Phaser.GameObjects.Container | null = null;
  private flipping = false;
  private pending = 0;

  constructor() { super('Album'); this.toggleKey = 'L'; }

  build() {
    this.zoom = null;
    this.flipping = false;
    placeholders(this);
    paperTexture(this, 'albumPageL', 276, 296, 51, '#efe0c2');
    paperTexture(this, 'albumPageR', 276, 296, 57, '#efe0c2');
    const R = this.root;
    R.add(this.add.rectangle(320, 182, 584, 318, 0x3a4d73).setStrokeStyle(2, 0x2a1d23));
    R.add(this.add.rectangle(320, 182, 574, 308, 0x2e3e60));
    this.book = this.add.container(320, 0);
    R.add(this.book);
    this.loadMedia();
    this.collect();
    this.render();

    // 넘기기
    const prev = this.add.text(22, GAME_H / 2, '‹', { fontFamily: FONT_BOLD, fontSize: '26px', color: '#f3e6cc' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const next = this.add.text(GAME_W - 22, GAME_H / 2, '›', { fontFamily: FONT_BOLD, fontSize: '26px', color: '#f3e6cc' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    prev.on('pointerdown', () => this.flip(-1));
    next.on('pointerdown', () => this.flip(1));
    R.add([prev, next]);
    const kb = this.input.keyboard!;
    kb.on('keydown-LEFT', () => this.flip(-1)); kb.on('keydown-A', () => this.flip(-1));
    kb.on('keydown-RIGHT', () => this.flip(1)); kb.on('keydown-D', () => this.flip(1));
    // 스와이프
    let sx = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { sx = p.x; });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => { if (!this.zoom && Math.abs(p.x - sx) > 60) this.flip(p.x < sx ? 1 : -1); });
  }

  /** 실제 사진 파일과 게임 속 사진을 불러온다. 실패해도 플레이스홀더가 남는다. */
  private loadMedia() {
    let queued = 0;
    MEDIA.forEach((m) => {
      if (m.type !== 'photo' || !m.src) return;
      const key = 'media-' + m.id;
      if (this.textures.exists(key)) return;
      this.load.image(key, assetUrl(m.src));
      queued++;
    });
    if (queued) {
      this.load.on('loaderror', (f: Phaser.Loader.File) => console.warn('[album] 사진을 불러오지 못했어요:', f.src));
      this.load.once('complete', () => { if (this.scene.isActive()) { this.collect(); this.render(); } });
      this.load.start();
    }
    this.pending = 0;
    Save.d.photos.forEach((ph) => {
      const key = 'shot-' + ph.id;
      if (this.textures.exists(key)) return;
      this.pending++;
      this.textures.once('addtexture-' + key, () => {
        this.pending--;
        if (this.pending === 0 && this.scene.isActive()) { this.collect(); this.render(); }
      });
      try { this.textures.addBase64(key, ph.data); } catch { this.pending--; }
    });
  }

  private collect() {
    const sp: Spread[] = [];
    const opened = MEDIA.filter((m) => Save.isUnlocked(m.id)).length;
    sp.push({ kind: 'cover', title: TRIP.title, cards: [], note: `열린 추억 ${opened} / ${MEDIA.length}  ·  우리가 찍은 사진 ${Save.d.photos.length}장` });
    ALBUM_SECTIONS.forEach((s) => {
      const cards: Card[] = MEDIA.filter((m) => m.location === s.location).map((m) => {
        const locked = !Save.isUnlocked(m.id);
        const real = 'media-' + m.id;
        const hasReal = !locked && m.type === 'photo' && this.textures.exists(real);
        return {
          key: m.id, title: m.title, date: m.date, caption: m.caption, locked, isVideo: m.type === 'video', video: m.src || undefined,
          tex: hasReal ? real : 'ph-' + m.placeholder, hasReal,
        };
      });
      for (let i = 0; i < Math.max(1, cards.length); i += 4) sp.push({ kind: 'section', title: s.title, stamp: s.stamp, location: s.location, cards: cards.slice(i, i + 4) });
    });
    const shots = [...Save.d.photos].reverse();
    const shotCards: Card[] = shots.map((ph) => {
      const d = new Date(ph.time);
      const key = 'shot-' + ph.id;
      return {
        key, title: LOCATION_MAP[ph.location]?.name ?? '파리', date: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} (게임 속 사진)`,
        caption: '', locked: false, isVideo: false, tex: this.textures.exists(key) ? key : 'ph-street', hasReal: this.textures.exists(key),
      };
    });
    if (!shotCards.length) sp.push({ kind: 'section', title: '우리가 찍은 사진', stamp: 'PHOTO', cards: [], note: '여행 중 카메라(C)로 찍은 사진이 여기에 모여요.' });
    for (let i = 0; i < shotCards.length; i += 4) sp.push({ kind: 'section', title: '우리가 찍은 사진', stamp: 'PHOTO', cards: shotCards.slice(i, i + 4) });
    this.spreads = sp;
    this.page = Math.min(this.page, sp.length - 1);
  }

  private render() {
    const B = this.book;
    B.removeAll(true);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { B.add(o); return o; };
    add(this.add.image(-278, 34, 'albumPageL').setOrigin(0));
    add(this.add.image(2, 34, 'albumPageR').setOrigin(0));
    add(this.add.rectangle(0, 182, 4, 298, 0x8a7258, 0.5));
    const s = this.spreads[this.page];
    add(this.add.text(270, 316, `${this.page + 1} / ${this.spreads.length}`, { fontFamily: FONT, fontSize: '9px', color: '#8a7258' }).setOrigin(1, 0));

    if (s.kind === 'cover') {
      add(this.add.text(-140, 110, TRIP.title, { fontFamily: FONT_BOLD, fontSize: '18px', color: INK }).setOrigin(0.5));
      add(this.add.text(-140, 136, '우리의 추억 앨범', { fontFamily: FONT, fontSize: '12px', color: '#7a5e48' }).setOrigin(0.5));
      add(this.add.text(-140, 162, TRIP.dates, { fontFamily: FONT, fontSize: '10px', color: '#8a7258' }).setOrigin(0.5));
      add(stamp(this, -140, 230, 'PARIS', 0xb84a46, 30, -10));
      add(this.add.text(140, 90, s.note ?? '', { fontFamily: FONT, fontSize: '11px', color: INK }).setOrigin(0.5));
      add(this.add.text(140, 150, '실제 사진·영상은\npublic/media/ 폴더에 넣고\nsrc/data/media.ts 에 경로를 적으면\n이 앨범에 그대로 나타나요.', { fontFamily: FONT, fontSize: '10px', color: '#7a5e48', align: 'center', lineSpacing: 6 }).setOrigin(0.5));
      add(this.add.text(140, 250, '→ 넘겨 보기', { fontFamily: FONT, fontSize: '11px', color: '#b84a46' }).setOrigin(0.5));
      add(this.add.image(-140, 64, 'tapeRose').setScale(2, 1.2).setAngle(-3));
      return;
    }
    add(this.add.text(-252, 50, s.title, { fontFamily: FONT_BOLD, fontSize: '15px', color: INK }));
    if (s.stamp) add(stamp(this, 226, 70, s.stamp, 0x3a4d73, 24, 10));
    const placeName = s.location ? LOCATION_MAP[s.location]?.name : '';
    if (placeName) add(this.add.text(-252, 72, `— ${placeName}에서`, { fontFamily: FONT, fontSize: '10px', color: '#8a7258' }));
    if (!s.cards.length) {
      add(this.add.text(-140, 180, s.note ?? '아직 비어 있는 페이지', { fontFamily: FONT, fontSize: '11px', color: '#a8967e', align: 'center', wordWrap: { width: 220 } }).setOrigin(0.5));
      return;
    }
    const pos: [number, number][] = [[-196, 176], [-82, 214], [84, 160], [196, 206]];
    s.cards.forEach((c, i) => {
      const [x, y] = pos[i];
      const pc = this.polaroid(c, x, y, ((i * 37) % 9) - 4);
      add(pc);
    });
  }

  private polaroid(c: Card, x: number, y: number, angle: number, scale = 1) {
    const con = this.add.container(x, y).setAngle(angle).setScale(scale);
    const shadow = this.add.rectangle(3, 3, 108, 124, 0x2a1d23, 0.25);
    const frame = this.add.rectangle(0, 0, 108, 124, c.locked ? 0xe6dccb : 0xfffbf2).setStrokeStyle(1, 0xcdbca2);
    con.add([shadow, frame]);
    if (c.locked) {
      con.add(this.add.rectangle(0, -14, PW, PH, 0xcfc4b0));
      con.add(this.add.text(0, -14, '?', { fontFamily: FONT_BOLD, fontSize: '22px', color: '#a8967e' }).setOrigin(0.5));
      con.add(this.add.text(0, 38, '아직 열리지 않은 추억', { fontFamily: FONT, fontSize: '8px', color: '#a8967e' }).setOrigin(0.5));
    } else {
      const img = this.add.image(0, -14, c.tex);
      // 사진 영역에 꽉 차게 (잘라내기)
      const sc = Math.max(PW / img.width, PH / img.height);
      img.setScale(sc);
      img.setCrop((img.width - PW / sc) / 2, (img.height - PH / sc) / 2, PW / sc, PH / sc);
      con.add(img);
      if (c.isVideo) {
        con.add(this.add.circle(0, -14, 13, 0x2a1d23, 0.7));
        con.add(this.add.triangle(2, -14, 0, -7, 0, 7, 11, 0, 0xfff8ec).setOrigin(0.5));
      }
      con.add(this.add.text(0, 34, c.title, { fontFamily: FONT, fontSize: '9px', color: INK, align: 'center', wordWrap: { width: 100 } }).setOrigin(0.5, 0));
      con.add(this.add.text(0, 49, c.date, { fontFamily: FONT, fontSize: '7px', color: '#8a7258' }).setOrigin(0.5, 0));
      const z = this.add.zone(0, 0, 108, 124).setInteractive({ useHandCursor: true });
      z.on('pointerup', (p: Phaser.Input.Pointer) => { if (Math.abs(p.x - p.downX) < 10) this.openZoom(c); });
      con.add(z);
    }
    con.add(this.add.image(0, -64, ['tapeRose', 'tapeYellow', 'tapeBlue'][Math.abs(angle) % 3]).setAngle(-angle * 1.5 + 4));
    return con;
  }

  private openZoom(c: Card) {
    if (this.zoom || this.flipping) return;
    Audio2.sfx('page', { vol: 0.4 });
    const z = this.add.container(0, 0);
    this.zoom = z;
    const bg = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0b0a10, 0.8).setOrigin(0).setInteractive();
    bg.on('pointerdown', () => this.closeZoom());
    z.add(bg);
    const pc = this.polaroid({ ...c }, 200, 180, -2, 2.3);
    (pc.list.find((o) => o instanceof Phaser.GameObjects.Zone) as Phaser.GameObjects.Zone | undefined)?.destroy();
    z.add(pc);
    z.add(this.add.text(370, 96, c.title, { fontFamily: FONT_BOLD, fontSize: '15px', color: '#f3e6cc', wordWrap: { width: 240 } }));
    z.add(this.add.text(370, 122, c.date, { fontFamily: FONT, fontSize: '10px', color: '#eda7b1' }));
    const desc = c.caption || (c.hasReal ? '' : '(아직 실제 사진이 연결되지 않았어요. src/data/media.ts 에서 바꿀 수 있어요.)');
    z.add(this.add.text(370, 146, desc, { fontFamily: FONT, fontSize: '11px', color: '#d4c8b8', wordWrap: { width: 240, useAdvancedWrap: true }, lineSpacing: 6 }));
    if (c.isVideo) {
      const label = c.video ? '▶ 영상 보기' : '영상 파일이 아직 없어요';
      const b = this.add.text(370, 250, label, { fontFamily: FONT, fontSize: '12px', color: '#2a1d23', backgroundColor: c.video ? '#f4d48a' : '#a8967e', padding: { x: 10, y: 5 } }).setInteractive({ useHandCursor: !!c.video });
      if (c.video) b.on('pointerdown', async () => { Audio2.setAmbienceLevel(0.2); await playVideo(c.video!, c.title, c.caption); Audio2.setAmbienceLevel(1); });
      z.add(b);
    }
    z.add(this.add.text(GAME_W / 2, GAME_H - 18, '아무 곳이나 누르면 돌아가요', { fontFamily: FONT, fontSize: '9px', color: '#8a86a0' }).setOrigin(0.5));
    z.setAlpha(0);
    this.tweens.add({ targets: z, alpha: 1, duration: 250 });
  }

  private closeZoom() {
    if (!this.zoom) return;
    const z = this.zoom;
    this.zoom = null;
    this.tweens.add({ targets: z, alpha: 0, duration: 200, onComplete: () => z.destroy() });
  }

  private flip(d: number) {
    if (this.zoom || this.flipping) return;
    const n = this.page + d;
    if (n < 0 || n >= this.spreads.length) return;
    this.flipping = true;
    Audio2.sfx('page', { vol: 0.6 });
    this.tweens.add({
      targets: this.book, scaleX: 0.02, x: 320 + d * -40, duration: 170, ease: 'Sine.in',
      onComplete: () => {
        this.page = n;
        this.render();
        this.tweens.add({ targets: this.book, scaleX: 1, x: 320, duration: 200, ease: 'Sine.out', onComplete: () => { this.flipping = false; } });
      },
    });
  }

  close() {
    if (this.zoom) { this.closeZoom(); return; }
    super.close();
  }
}
