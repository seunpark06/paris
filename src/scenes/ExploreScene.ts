import Phaser from 'phaser';
import { D, ZOOM, GAME_W, GAME_H } from '../core/constants';
import { bus } from '../core/bus';
import { Actor } from '../characters/Actor';
import { Npc, type NpcBehavior } from '../characters/Npc';
import { Save } from '../systems/SaveSystem';
import { Input } from '../systems/InputState';
import { Audio2 } from '../systems/AudioSystem';
import { TimeOfDay, TOD_VALUE, type TodName } from '../systems/TimeOfDay';
import { UIScene } from './UIScene';
import { CHARACTERS, otherChar } from '../data/characters';
import { getLines, type Line } from '../data/dialogues';
import { LOCATION_MAP } from '../data/locations';
import { SECRETS } from '../data/secrets';
import { MEDIA } from '../data/media';
import { Flow } from '../systems/Flow';
import type { TrackId, AmbienceId } from '../data/audio';
import { hexToNum, clamp } from '../core/util';

export interface SceneData {
  free?: boolean;
  tod?: TodName;
  mode?: string;
  stepIndex?: number;
}

export interface Interactable {
  x: number;
  y: number;
  r: number;
  label: string | (() => string);
  cond?: () => boolean;
  use: () => void | Promise<void>;
  follow?: { x: number; y: number };
  headY?: number;
  /** 다른 상호작용이 근처에 없을 때만, 멈춰서 바라볼 때만 고른다 (친구에게 말 걸기) */
  lowPriority?: boolean;
}

interface Trigger {
  x0: number; x1: number; y0: number; y1: number;
  once: boolean; fired: boolean;
  cond?: () => boolean;
  fn: () => void | Promise<void>;
}

interface Light {
  img: Phaser.GameObjects.Image;
  base: number;
  nightOnly: boolean;
  flicker: number;
  seed: number;
}

/**
 * 걸어 다니는 장소들의 공통 기반.
 * - 2.5D 거리: 플레이어는 '걸을 수 있는 띠(band)' 안에서 움직인다
 * - 친구 캐릭터가 발자취를 따라 걷는다
 * - 시간대 틴트, 가로등/창문 조명, 하늘·별·구름
 * - 상호작용, 트리거, 사진 찍기, 이스터에그
 */
export abstract class ExploreScene extends Phaser.Scene {
  abstract location: string;
  abstract music: TrackId;
  abstract ambience: AmbienceId;
  surface: 'stone' | 'tile' | 'wood' = 'stone';
  worldW = 960;
  worldH = 180;
  band: (x: number) => [number, number] = () => [130, 172];
  colliders: Phaser.Geom.Rectangle[] = [];
  interactables: Interactable[] = [];
  triggers: Trigger[] = [];
  glows: Light[] = [];
  shaded: (Phaser.GameObjects.Components.Tint & Phaser.GameObjects.GameObject)[] = [];
  litLayers: { img: Phaser.GameObjects.Image; max: number }[] = [];
  stars: Phaser.GameObjects.Sprite[] = [];
  player!: Actor;
  friend!: Actor;
  tod = new TimeOfDay(1);
  data0: SceneData = {};
  busy = false;
  followFriend = true;
  protected trail: { x: number; y: number }[] = [];
  private sky!: Phaser.GameObjects.Graphics;
  private skyKey = '';
  private lastTint = -1;
  private nearest: Interactable | null = null;
  private idleStage = 0;
  skyEnabled = true;
  cameraLerp = 0.08;
  followOffsetY = 12;
  /** 일어서기 등 직후에 같은 키 입력이 다시 상호작용으로 이어지지 않도록 */
  protected actionBlockUntil = 0;
  runSpeed = 92;
  walkSpeed = 54;

  get UI() { return UIScene.I; }
  get free() { return !!this.data0.free; }

  init(data: SceneData) {
    this.data0 = data ?? {};
    this.colliders = [];
    this.interactables = [];
    this.triggers = [];
    this.glows = [];
    this.shaded = [];
    this.litLayers = [];
    this.stars = [];
    this.trail = [];
    this.actionBlockUntil = 0;
    this.busy = false;
    this.followFriend = true;
    this.lastTint = -1;
    this.skyKey = '';
    this.idleStage = 0;
  }

  /** 각 장소가 구현: 맵 만들기 */
  abstract build(): void;
  /** 장소 도착 후 이야기 시작 */
  abstract story(): Promise<void>;
  /** 플레이어 시작 위치 */
  abstract spawn(): { x: number; y: number; face?: 'left' | 'right' | 'up' | 'down' };

  /** 매 프레임 장소별 갱신 */
  tick(_dt: number) {}

  create() {
    Input.clearAction();
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    cam.setRoundPixels(true);
    this.tod.t = this.data0.tod ? TOD_VALUE[this.data0.tod] : this.tod.t;

    if (this.skyEnabled) {
      this.sky = this.add.graphics().setScrollFactor(0).setDepth(D.SKY);
    }
    this.build();
    cam.setBounds(0, 0, this.worldW, this.worldH);

    const sp = this.spawn();
    const pid = Save.d.player, fid = otherChar(pid);
    this.player = new Actor(this, sp.x, sp.y, pid);
    this.friend = new Actor(this, sp.x - 18, sp.y + 2, fid);
    this.player.footsteps = this.surface;
    this.player.face(sp.face ?? 'right');
    this.friend.face(sp.face ?? 'right');
    for (let i = 0; i < 40; i++) this.trail.push({ x: sp.x - 18, y: sp.y + 2 });
    cam.startFollow(this.player, true, this.cameraLerp, this.cameraLerp, 0, this.followOffsetY);

    // 친구에게 말 걸기
    this.interactables.push({
      x: 0, y: 0, r: 22, follow: this.friend, headY: 36, lowPriority: true,
      label: () => `${CHARACTERS[fid].name}에게 말 걸기`,
      use: () => this.chatFriend(),
    });

    // 이스터에그
    SECRETS.filter((s) => s.scene === this.scene.key).forEach((s) => {
      this.addInteract({
        x: s.x, y: s.y, r: 18, label: s.label,
        use: async () => {
          await this.say(s.lines);
          if (s.flag) Save.setFlag(s.flag);
          if (s.item) this.collect(s.item);
        },
      });
    });

    this.UI.setActors({ seeun: pid === 'seeun' ? this.player : this.friend, hyeji: pid === 'hyeji' ? this.player : this.friend, ...this.extraActors() }, cam);

    // 사운드
    Audio2.playMusic(this.music, 3);
    Audio2.playAmbience(this.ambience, 3);

    // 이벤트
    const onPhoto = () => this.takePhoto();
    const onPause = (p: boolean) => { if (p) this.scene.pause(); else this.scene.resume(); };
    bus.on('photo-request', onPhoto);
    bus.on('world-pause', onPause);
    this.events.once('shutdown', () => {
      bus.off('photo-request', onPhoto);
      bus.off('world-pause', onPause);
      this.UI.showPrompt(null);
    });

    this.applyTime(true);
    this.enter();
  }

  extraActors(): Record<string, { x: number; y: number }> { return {}; }

  private async enter() {
    const first = Save.visit(this.location);
    this.scene.bringToTop('UI');
    await this.UI.fadeIn(1500);
    const loc = LOCATION_MAP[this.location];
    this.UI.setHud(true, loc ? `${loc.name}${this.free ? '  ·  자유 여행' : ''}` : '');
    if (first) {
      const unlocked = MEDIA.filter((m) => m.unlock === 'visit:' + this.location);
      if (unlocked.length) this.time.delayedCall(5200, () => this.UI.toast('추억 앨범에 새 페이지가 열렸어요'));
    }
    await this.story();
  }

  // ─────────── 만들기 도우미 ───────────
  shade<T extends Phaser.GameObjects.Components.Tint & Phaser.GameObjects.GameObject>(o: T) {
    this.shaded.push(o);
    return o;
  }

  img(tex: string, x: number, y: number, depth: number, frame?: number | string, sf = 1) {
    const i = this.add.image(x, y, tex, frame).setDepth(depth).setScrollFactor(sf);
    return this.shade(i);
  }

  /** 바닥 위 소품: 발(아래쪽 중앙) 기준. collide: 충돌 상자 [폭, 높이] */
  prop(tex: string, x: number, y: number, collide?: [number, number], frame?: number) {
    const i = this.add.image(x, y, tex, frame).setOrigin(0.5, 1).setDepth(D.ACTORS + y);
    this.shade(i);
    if (collide) this.colliders.push(new Phaser.Geom.Rectangle(x - collide[0] / 2, y - collide[1], collide[0], collide[1]));
    return i;
  }

  animProp(tex: string, x: number, y: number, frames: number[], rate: number, collide?: [number, number]) {
    const key = `${tex}-anim-${frames.join('')}-${rate}`;
    if (!this.anims.exists(key)) this.anims.create({ key, frames: frames.map((f) => ({ key: tex, frame: f })), frameRate: rate, repeat: -1 });
    const s = this.add.sprite(x, y, tex, frames[0]).setOrigin(0.5, 1).setDepth(D.ACTORS + y);
    s.play({ key, startFrame: Math.floor(Math.random() * frames.length) });
    this.shade(s);
    if (collide) this.colliders.push(new Phaser.Geom.Rectangle(x - collide[0] / 2, y - collide[1], collide[0], collide[1]));
    return s;
  }

  block(x: number, y: number, w: number, h: number) {
    this.colliders.push(new Phaser.Geom.Rectangle(x, y, w, h));
  }

  /** 빛: 밤에만 켜지는 가로등/창문 등 */
  light(x: number, y: number, color: number, scale = 1, opt: { nightOnly?: boolean; alpha?: number; flicker?: number; sf?: number } = {}) {
    const img = this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(scale).setDepth(D.LIGHTS).setScrollFactor(opt.sf ?? 1);
    this.glows.push({ img, base: opt.alpha ?? 0.8, nightOnly: opt.nightOnly ?? true, flicker: opt.flicker ?? 0, seed: Math.random() * 100 });
    return img;
  }

  /** 건물의 밤 창문 레이어 */
  litLayer(img: Phaser.GameObjects.Image, max = 1) {
    this.litLayers.push({ img, max });
    img.setAlpha(0);
    return img;
  }

  building(key: string, x: number, groundY: number, depth = D.BACK) {
    const b = this.img(key, x, groundY, depth).setOrigin(0, 1);
    const l = this.add.image(x, groundY, key + '_lit').setOrigin(0, 1).setDepth(depth + 0.5);
    this.litLayer(l, 1);
    return b;
  }

  tile(tex: string, x: number, y: number, w: number, h: number, depth = D.GROUND) {
    const t = this.add.tileSprite(x, y, w, h, tex).setOrigin(0).setDepth(depth);
    this.shade(t);
    return t;
  }

  npc(sheet: string, x: number, y: number, b: NpcBehavior) {
    const n = new Npc(this, x, y, sheet, b);
    this.shade(n);
    return n;
  }

  addInteract(i: Interactable) {
    this.interactables.push(i);
    return i;
  }

  addTrigger(x0: number, x1: number, fn: () => void | Promise<void>, opt: { once?: boolean; y0?: number; y1?: number; cond?: () => boolean } = {}) {
    this.triggers.push({ x0, x1, y0: opt.y0 ?? -9999, y1: opt.y1 ?? 9999, once: opt.once ?? true, fired: false, cond: opt.cond, fn });
  }

  clouds(n: number, yMin: number, yMax: number, sf = 0.15, alpha = 0.9) {
    for (let i = 0; i < n; i++) {
      const c = this.add.image(Math.random() * this.worldW * sf + Math.random() * 320, yMin + Math.random() * (yMax - yMin), 'cloud' + (i % 3))
        .setScrollFactor(sf, 0.1).setDepth(D.SKY + 2).setAlpha(alpha);
      c.setData('v', 2 + Math.random() * 4);
      this.shade(c);
      this.events.on('update', (_t: number, dt: number) => {
        c.x += (c.getData('v') * dt) / 1000;
        if (c.x > this.worldW * sf + 360) c.x = -120;
      });
    }
  }

  starfield(n: number, yMax: number) {
    for (let i = 0; i < n; i++) {
      const s = this.add.sprite(Math.random() * 640, Math.random() * yMax + 90, 'star', Math.floor(Math.random() * 3)).setScrollFactor(0).setDepth(D.SKY + 1).setAlpha(0);
      s.setData('ph', Math.random() * 10);
      this.stars.push(s);
    }
  }

  birds(n: number, y: number) {
    if (!this.anims.exists('bird-fly')) this.anims.create({ key: 'bird-fly', frames: [{ key: 'bird', frame: 0 }, { key: 'bird', frame: 1 }], frameRate: 5, repeat: -1 });
    for (let i = 0; i < n; i++) {
      const b = this.add.sprite(-20 - i * 14, y + (i % 2) * 6, 'bird').setDepth(D.SKY + 3).setScrollFactor(0.3, 0.2).play({ key: 'bird-fly', startFrame: i % 2 });
      b.setData('v', 14 + Math.random() * 6);
      this.shade(b);
      this.events.on('update', (_t: number, dt: number) => {
        b.x += (b.getData('v') * dt) / 1000;
        b.y += Math.sin(_t / 600 + i) * 0.03;
        if (b.x > this.worldW * 0.3 + 400) b.x = -60 - Math.random() * 300;
      });
    }
  }

  leaves(rate = 900) {
    const p = this.add.particles(0, 0, 'leaf', {
      x: { min: -40, max: 360 }, y: -10,
      lifespan: 9000, speedX: { min: 8, max: 26 }, speedY: { min: 10, max: 22 },
      frame: [0, 1, 2], rotate: { min: 0, max: 360 }, frequency: rate, quantity: 1,
      alpha: { start: 1, end: 0.4 },
    }).setScrollFactor(0).setDepth(D.WEATHER);
    p.setPosition(160, 90);
    return p;
  }

  // ─────────── 이야기 도우미 ───────────
  say(keyOrLines: string | Line[]) {
    const lines = typeof keyOrLines === 'string' ? getLines(keyOrLines) : keyOrLines;
    this.player.motion(0, 0, false);
    return this.UI.say(lines);
  }
  ask(q: string | null, opts: string[]) { return this.UI.ask(q, opts); }

  collect(id: string) {
    if (Save.addItem(id)) return this.UI.itemGet(id);
    return Promise.resolve();
  }

  async chatFriend() {
    const lines = getLines('chat.' + this.scene.key);
    this.friend.faceToward(this.player.x, this.player.y);
    this.player.faceToward(this.friend.x, this.friend.y);
    if (!lines.length) return;
    const n = (this.registry.get('chat-' + this.scene.key) ?? 0) as number;
    this.registry.set('chat-' + this.scene.key, n + 1);
    await this.say([lines[n % lines.length]]);
  }

  /** 두 사람이 나란히 앉는다 */
  async sitTogether(x: number, y: number, face: 'down' | 'up' = 'down', gap = 14) {
    this.busy = true;
    this.followFriend = false;
    await Promise.all([this.player.walkTo(x + gap / 2, y, 46), this.friend.walkTo(x - gap / 2, y, 46)]);
    this.player.setPose('sit', face);
    this.friend.setPose('sit', face);
  }
  standUp() {
    Input.clearAction();
    this.actionBlockUntil = this.time.now + 400;
    this.player.setPose('idle', 'down');
    this.friend.setPose('idle', 'down');
    this.followFriend = true;
    this.busy = false;
    this.trail = this.trail.map(() => ({ x: this.friend.x, y: this.friend.y }));
  }

  finish(nextStepFromStory = true) {
    if (this.free) return Flow.travel(this, 'MapOverlay', { free: true, standalone: true });
    if (nextStepFromStory) return Flow.next(this);
  }

  async takePhoto() {
    if (this.busy || this.UI.dialogueActive || this.UI.overlayOpen) return;
    this.busy = true;
    const pf = this.player.facing;
    this.player.setPose('photo', pf === 'up' ? 'down' : pf);
    this.friend.setPose('wave', this.friend.x < this.player.x ? 'right' : 'left');
    this.friend.faceToward(this.player.x, this.player.y + 30);
    this.friend.setPose('wave');
    const data = await this.UI.photoMode();
    if (data) {
      const before = MEDIA.filter((m) => Save.isUnlocked(m.id)).length;
      Save.addPhoto(this.location, data);
      const after = MEDIA.filter((m) => Save.isUnlocked(m.id)).length;
      if (!Save.hasItem('photo')) await this.collect('photo');
      else if (after > before) this.UI.toast('추억 앨범에 그날의 사진이 한 장 더 열렸어요');
      this.onPhoto();
    }
    this.player.setPose('idle');
    this.friend.setPose('idle');
    this.busy = false;
  }
  onPhoto() {}

  // ─────────── 업데이트 ───────────
  update(time: number, dt: number) {
    const sec = dt / 1000;
    // 이동
    if (!this.busy && !this.player.autoWalking) {
      const v = Input.vec();
      const sp = v.run ? this.runSpeed : this.walkSpeed;
      let nx = this.player.x + v.x * sp * sec;
      let ny = this.player.y + v.y * sp * sec * 0.8;
      // 충돌 (축 분리)
      if (this.hits(nx, this.player.y)) nx = this.player.x;
      if (this.hits(nx, ny)) ny = this.player.y;
      nx = clamp(nx, 8, this.worldW - 8);
      const [b0, b1] = this.band(nx);
      ny = clamp(ny, b0, b1);
      const moved = Math.hypot(nx - this.player.x, ny - this.player.y) > 0.01;
      this.player.setPosition(nx, ny);
      this.player.motion(moved ? v.x : 0, moved ? v.y : 0, v.run);
      if (moved) this.idleStage = 0;
    }
    // 친구 따라오기
    const last = this.trail[this.trail.length - 1];
    if (Math.hypot(this.player.x - last.x, this.player.y - last.y) > 1.2) {
      this.trail.push({ x: this.player.x, y: this.player.y });
      if (this.trail.length > 40) this.trail.shift();
    }
    if (this.followFriend && !this.friend.autoWalking) {
      const target = this.trail[Math.max(0, this.trail.length - 18)];
      const dx = target.x - this.friend.x, dy = target.y - this.friend.y;
      const dist = Math.hypot(dx, dy);
      const distToPlayer = Math.hypot(this.player.x - this.friend.x, this.player.y - this.friend.y);
      if (dist > 1.5 && distToPlayer > 16) {
        const sp = Math.min(dist * 4, this.player.pose === 'run' ? this.runSpeed * 1.05 : this.walkSpeed * 1.08) * sec;
        this.friend.x += (dx / dist) * Math.min(sp, dist);
        this.friend.y += (dy / dist) * Math.min(sp, dist);
        this.friend.motion(dx, dy, this.player.pose === 'run');
      } else if (this.friend.pose === 'walk' || this.friend.pose === 'run') {
        this.friend.motion(0, 0, false);
      }
    }
    // 오래 멈춰 있을 때의 대기 모션
    if (!this.busy && this.player.pose === 'idle' && this.friend.pose === 'idle') {
      const idle = time - Math.max(this.player.lastMove, 0);
      if (idle > 7000 && this.idleStage === 0) { this.idleStage = 1; this.friend.faceToward(this.player.x, this.player.y); }
      if (idle > 13000 && this.idleStage === 1) { this.idleStage = 2; this.player.face('down'); this.friend.face('down'); }
      if (idle > 20000 && this.idleStage === 2) {
        this.idleStage = 3;
        this.friend.setPose('wave', 'down');
        this.time.delayedCall(1600, () => { if (this.friend.pose === 'wave') this.friend.setPose('idle'); });
      }
    }
    // 상호작용 대상
    let best: Interactable | null = null;
    let bestD = 1e9;
    if (!this.busy && !this.UI.dialogueActive) {
      const standing = this.player.pose === 'idle';
      for (const pass of [false, true]) {
        for (const it of this.interactables) {
          if (!!it.lowPriority !== pass) continue;
          if (it.cond && !it.cond()) continue;
          const ix = it.follow ? it.follow.x : it.x, iy = it.follow ? it.follow.y : it.y;
          if (pass) {
            // 친구: 걷는 중엔 띄우지 않고, 친구 쪽을 바라보고 있을 때만
            if (!standing) continue;
            const dx = ix - this.player.x, dy = iy - this.player.y;
            const f = this.player.facing;
            const facingIt = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? f === 'left' : f === 'right') : (dy < 0 ? f === 'up' : f === 'down');
            if (!facingIt) continue;
          }
          const d = Math.hypot(ix - this.player.x, (iy - this.player.y) * 1.4);
          if (d < it.r && d < bestD) { best = it; bestD = d; }
        }
        if (best) break;
      }
    }
    if (best !== this.nearest) {
      this.nearest = best;
      if (best) {
        const label = typeof best.label === 'function' ? best.label() : best.label;
        const anchor = best.follow ? { get x() { return best!.follow!.x; }, get y() { return best!.follow!.y - (best!.headY ?? 30); } } : { x: best.x, y: best.y - (best.headY ?? 24) };
        this.UI.showPrompt(anchor, label);
      } else this.UI.showPrompt(null);
    }
    const acted = Input.consumeAction();
    if (acted && this.nearest && !this.busy && time >= this.actionBlockUntil) {
      const it = this.nearest;
      this.nearest = null;
      this.UI.showPrompt(null);
      Promise.resolve(it.use()).catch((e) => console.error(e));
    }
    // 트리거
    if (!this.busy && !this.UI.dialogueActive) {
      for (const t of this.triggers) {
        if (t.fired && t.once) continue;
        if (t.cond && !t.cond()) continue;
        if (this.player.x >= t.x0 && this.player.x <= t.x1 && this.player.y >= t.y0 && this.player.y <= t.y1) {
          if (!t.fired) { t.fired = true; Promise.resolve(t.fn()).catch((e) => console.error(e)); }
        } else if (!t.once) t.fired = false;
      }
    }
    this.tick(dt);
    this.applyTime(false);
  }

  hits(x: number, y: number) {
    const fx = x - 4, fy = y - 3, fw = 8, fh = 4;
    for (const r of this.colliders) if (fx < r.right && fx + fw > r.x && fy < r.bottom && fy + fh > r.y) return true;
    return false;
  }

  /** 시간대 반영: 하늘, 틴트, 조명 */
  applyTime(force: boolean) {
    const t = this.tod;
    const tint = t.tint();
    if (force || tint !== this.lastTint) {
      this.lastTint = tint;
      for (const o of this.shaded) if (o.active && typeof o.setTint === 'function') o.setTint(tint); else if (o.active && (o as unknown as Phaser.GameObjects.Rectangle).setFillStyle && o.getData('fill') !== undefined) (o as unknown as Phaser.GameObjects.Rectangle).setFillStyle(Phaser.Display.Color.ValueToColor(o.getData('fill')).color);
      this.player?.setTint(tint);
      this.friend?.setTint(tint);
    }
    const night = t.night();
    const now = this.time.now;
    for (const l of this.glows) {
      const f = l.flicker ? 1 - l.flicker * (0.5 + 0.5 * Math.sin(now / 90 + l.seed) * Math.sin(now / 37 + l.seed * 2)) : 1;
      l.img.setAlpha((l.nightOnly ? night : 1) * l.base * f);
    }
    for (const l of this.litLayers) l.img.setAlpha(night * l.max);
    const st = t.stars();
    for (const s of this.stars) {
      const ph = s.getData('ph') as number;
      s.setAlpha(st * (0.55 + 0.45 * Math.sin(now / 700 + ph * 3)));
    }
    if (this.sky) {
      const [a, b, c] = t.sky();
      const z = this.cameras.main.zoom;
      const key = a + b + c + z;
      if (key !== this.skyKey) {
        this.skyKey = key;
        const g = this.sky;
        g.clear();
        const top = GAME_H / 2 - GAME_H / (2 * z), h = GAME_H / z;
        const bands = 24;
        const C = (hex: string) => Phaser.Display.Color.HexStringToColor(hex);
        for (let i = 0; i < bands; i++) {
          const f = i / (bands - 1);
          const col = f < 0.55 ? Phaser.Display.Color.Interpolate.ColorWithColor(C(a), C(b), 100, Math.round((f / 0.55) * 100)) : Phaser.Display.Color.Interpolate.ColorWithColor(C(b), C(c), 100, Math.round(((f - 0.55) / 0.45) * 100));
          g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
          const y0 = top + (i * h) / bands;
          g.fillRect(-GAME_W, i === 0 ? -GAME_H : y0, GAME_W * 3, i === 0 || i === bands - 1 ? GAME_H * 2 : h / bands + 1);
        }
      }
    }
  }

  setTod(t: number) { this.tod.t = t; }
  tweenTod(to: number, ms: number) {
    return new Promise<void>((res) => {
      this.tweens.addCounter({ from: this.tod.t, to, duration: ms, ease: 'Sine.inOut', onUpdate: (tw) => this.setTod(tw.getValue() ?? to), onComplete: () => res() });
    });
  }

  /** 무료 카메라 연출: 특정 지점으로 이동 + 줌 */
  async camTo(x: number, y: number, zoom: number, ms: number) {
    const cam = this.cameras.main;
    cam.stopFollow();
    await new Promise<void>((res) => {
      cam.pan(x, y, ms, 'Sine.easeInOut', true);
      cam.zoomTo(zoom, ms, 'Sine.easeInOut', true, (_c, p) => { if (p >= 1) res(); });
    });
  }
  camBack(ms = 1500) {
    const cam = this.cameras.main;
    cam.zoomTo(ZOOM, ms, 'Sine.easeInOut', true);
    cam.pan(this.player.x, this.player.y - this.followOffsetY, ms, 'Sine.easeInOut', true, (_c, p) => { if (p >= 1) cam.startFollow(this.player, true, this.cameraLerp, this.cameraLerp, 0, this.followOffsetY); });
  }

  hexTint(hex: string) { return hexToNum(hex); }
}
