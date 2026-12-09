import Phaser from 'phaser';
import { GAME_W, GAME_H, FONT, FONT_BOLD } from '../core/constants';
import { bus } from '../core/bus';
import { Save } from '../systems/SaveSystem';
import { Input } from '../systems/InputState';
import { Audio2 } from '../systems/AudioSystem';
import { CHARACTERS, otherChar, type CharId } from '../data/characters';
import type { Line } from '../data/dialogues';
import { ITEM_MAP } from '../data/items';
import type { ChapterStep } from '../data/chapters';
import { wait } from '../core/util';

type Speaker = { x: number; y: number; height?: number; displayHeight?: number; scene?: Phaser.Scene };

const CREAM = 0xf3e6cc, INK = 0x2a1d23, PAPER = 0xfbf3e1;

/**
 * 화면 위에 항상 떠 있는 UI 씬.
 * 대화(말풍선·내레이션·선택지), 아이템 획득, HUD, 사진 모드, 모바일 조작, 필름 그레인, 화면 전환을 담당.
 */
export class UIScene extends Phaser.Scene {
  static I: UIScene;
  private grain!: Phaser.GameObjects.TileSprite;
  private vignette!: Phaser.GameObjects.Image;
  private fader!: Phaser.GameObjects.Rectangle;
  private barTop!: Phaser.GameObjects.Rectangle;
  private barBot!: Phaser.GameObjects.Rectangle;
  private hud!: Phaser.GameObjects.Container;
  private hudButtons: Phaser.GameObjects.Image[] = [];
  private hudVisible = false;
  private place!: Phaser.GameObjects.Text;
  private prompt!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private promptTarget: Speaker | null = null;
  private bubble!: Phaser.GameObjects.Container;
  private bubbleG!: Phaser.GameObjects.Graphics;
  private bubbleName!: Phaser.GameObjects.Text;
  private bubbleText!: Phaser.GameObjects.Text;
  private bubbleArrow!: Phaser.GameObjects.Text;
  private narr!: Phaser.GameObjects.Text;
  private choiceBox!: Phaser.GameObjects.Container;
  private actors: Record<string, Speaker> = {};
  private cam: Phaser.Cameras.Scene2D.Camera | null = null;
  private speaker: Speaker | null = null;
  private typing = { full: '', shown: 0, acc: 0, done: true };
  private advanceResolve: (() => void) | null = null;
  private choiceResolve: ((i: number) => void) | null = null;
  private choiceIndex = 0;
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  dialogueActive = false;
  private photoActive: ((shoot: boolean) => void) | null = null;
  private viewfinder!: Phaser.GameObjects.Graphics;
  private vfHint!: Phaser.GameObjects.Text;
  private joyBase!: Phaser.GameObjects.Image;
  private joyKnob!: Phaser.GameObjects.Image;
  private actionBtn!: Phaser.GameObjects.Image;
  private actionLabel!: Phaser.GameObjects.Text;
  private joyPointer: number | null = null;
  private joyOrigin = { x: 0, y: 0 };
  isTouch = false;
  private idleHidden = false;
  private toastQueue: Promise<void> = Promise.resolve();
  overlayOpen = false;

  constructor() { super({ key: 'UI', active: false }); }

  create() {
    UIScene.I = this;
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
    this.input.addPointer(2);
    Input.bind(this);

    // 필름 그레인 & 비네팅 (가장 위)
    this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0).setScale(2).setDepth(900).setAlpha(0.85);
    this.grain = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'grain').setOrigin(0).setDepth(901).setAlpha(0.55);
    this.applySettings();
    Save.onChange(() => this.applySettings());

    // 레터박스
    this.barTop = this.add.rectangle(0, -30, GAME_W, 30, 0x0b0a10).setOrigin(0).setDepth(800);
    this.barBot = this.add.rectangle(0, GAME_H, GAME_W, 30, 0x0b0a10).setOrigin(0).setDepth(800);

    // HUD
    this.hud = this.add.container(0, 0).setDepth(500).setAlpha(0);
    const icons: [string, string, string, () => void][] = [
      ['hud-map', '지도 (M)', 'map', () => this.openOverlay('MapOverlay')],
      ['hud-diary', '여행 다이어리 (B)', 'diary', () => this.openOverlay('Diary')],
      ['hud-album', '추억 앨범 (L)', 'album', () => this.openOverlay('Album')],
      ['hud-camera', '사진 찍기 (C)', 'camera', () => bus.emit('photo-request')],
      ['hud-settings', '설정 (Esc)', 'settings', () => this.openOverlay('Settings')],
    ];
    const tip = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '12px', color: '#f3e6cc', backgroundColor: '#2a1d23', padding: { x: 4, y: 2 } }).setOrigin(1, 0).setVisible(false);
    icons.forEach(([tex, label, , fn], i) => {
      const x = GAME_W - 22 - (icons.length - 1 - i) * 36, y = 22;
      const plate = this.add.circle(x, y, 15, INK, 0.55);
      const img = this.add.image(x, y, 'icon-' + tex).setScale(2).setInteractive({ useHandCursor: true });
      img.on('pointerover', () => { img.setScale(2.25); tip.setText(label).setPosition(GAME_W - 8, 42).setVisible(true); });
      img.on('pointerout', () => { img.setScale(2); tip.setVisible(false); });
      img.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => { e.stopPropagation(); Audio2.sfx('ui'); tip.setVisible(false); fn(); });
      this.hud.add([plate, img]);
      this.hudButtons.push(img);
    });
    this.hud.add(tip);
    this.place = this.add.text(16, 14, '', { fontFamily: FONT, fontSize: '12px', color: '#f3e6cc', stroke: '#2a1d23', strokeThickness: 3 }).setAlpha(0);
    this.hud.add(this.place);

    // 상호작용 안내
    this.prompt = this.add.container(0, 0).setDepth(400).setVisible(false);
    const key = this.add.image(0, 0, 'keycap').setScale(2);
    const keyT = this.add.text(0, -1, this.isTouch ? '●' : 'E', { fontFamily: FONT_BOLD, fontSize: '12px', color: '#2a1d23' }).setOrigin(0.5);
    this.promptText = this.add.text(14, 0, '', { fontFamily: FONT, fontSize: '12px', color: '#fff8ec', stroke: '#2a1d23', strokeThickness: 3 }).setOrigin(0, 0.5);
    this.prompt.add([key, keyT, this.promptText]);
    this.tweens.add({ targets: this.prompt, y: '-=2', yoyo: true, repeat: -1, duration: 600, ease: 'Sine.inOut' });

    // 말풍선
    this.bubble = this.add.container(0, 0).setDepth(600).setVisible(false);
    this.bubbleG = this.add.graphics();
    this.bubbleName = this.add.text(0, 0, '', { fontFamily: FONT_BOLD, fontSize: '12px', color: '#fff8ec' });
    this.bubbleText = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '12px', color: '#2a1d23', lineSpacing: 5, wordWrap: { width: 230, useAdvancedWrap: true } });
    this.bubbleArrow = this.add.text(0, 0, '▼', { fontFamily: FONT, fontSize: '10px', color: '#d9798b' }).setOrigin(1, 1);
    this.tweens.add({ targets: this.bubbleArrow, alpha: 0.2, yoyo: true, repeat: -1, duration: 420 });
    this.bubble.add([this.bubbleG, this.bubbleName, this.bubbleText, this.bubbleArrow]);

    // 내레이션
    this.narr = this.add.text(GAME_W / 2, GAME_H - 46, '', { fontFamily: FONT, fontSize: '13px', color: '#f3e6cc', align: 'center', lineSpacing: 6, wordWrap: { width: 520, useAdvancedWrap: true }, stroke: '#0b0a10', strokeThickness: 3 }).setOrigin(0.5).setDepth(810).setVisible(false);

    this.choiceBox = this.add.container(0, 0).setDepth(820).setVisible(false);

    // 사진 모드
    this.viewfinder = this.add.graphics().setDepth(700).setVisible(false);
    this.vfHint = this.add.text(GAME_W / 2, GAME_H - 22, '', { fontFamily: FONT, fontSize: '12px', color: '#fff8ec', stroke: '#2a1d23', strokeThickness: 3 }).setOrigin(0.5).setDepth(701).setVisible(false);

    // 화면 전환용 페이드
    this.fader = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0b0a10).setOrigin(0).setDepth(850).setAlpha(0);

    // 모바일 조작
    this.joyBase = this.add.image(0, 0, 'joyBase').setScale(1.6).setDepth(450).setVisible(false);
    this.joyKnob = this.add.image(0, 0, 'joyKnob').setScale(1.6).setDepth(451).setVisible(false);
    this.actionBtn = this.add.image(GAME_W - 58, GAME_H - 62, 'actionBtn').setScale(1.4).setDepth(450).setVisible(false).setInteractive();
    this.actionLabel = this.add.text(GAME_W - 58, GAME_H - 62, '확인', { fontFamily: FONT_BOLD, fontSize: '12px', color: '#fff8ec' }).setOrigin(0.5).setDepth(452).setVisible(false);
    this.actionBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => { e.stopPropagation(); this.onAction(); this.actionBtn.setScale(1.25); });
    this.actionBtn.on('pointerup', () => this.actionBtn.setScale(1.4));
    this.actionBtn.on('pointerout', () => this.actionBtn.setScale(1.4));

    // 입력
    const kb = this.input.keyboard!;
    ['keydown-E', 'keydown-SPACE', 'keydown-ENTER'].forEach((k) => kb.on(k, () => this.onAction()));
    kb.on('keydown-UP', () => this.moveChoice(-1));
    kb.on('keydown-W', () => this.moveChoice(-1));
    kb.on('keydown-DOWN', () => this.moveChoice(1));
    kb.on('keydown-S', () => this.moveChoice(1));
    kb.on('keydown-M', () => this.hudShortcut('MapOverlay'));
    kb.on('keydown-B', () => this.hudShortcut('Diary'));
    kb.on('keydown-I', () => this.hudShortcut('Diary'));
    kb.on('keydown-L', () => this.hudShortcut('Album'));
    kb.on('keydown-C', () => { if (this.hudVisible && !this.dialogueActive && !this.overlayOpen && !this.photoActive) bus.emit('photo-request'); });
    kb.on('keydown-ESC', () => {
      if (this.photoActive) { const r = this.photoActive; this.photoActive = null; r(false); return; }
      this.hudShortcut('Settings');
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onPointerDown(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onPointerMove(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onPointerUp(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.onPointerUp(p));

    this.scale.on('resize', () => this.layoutTouch());
    this.layoutTouch();
  }

  applySettings() {
    const s = Save.d.settings;
    this.grain?.setVisible(s.grain);
    this.vignette?.setVisible(s.grain);
    Audio2.setVolumes(s.music, s.sfx);
  }

  private layoutTouch() {
    const show = this.isTouch && this.hudVisible;
    this.actionBtn?.setVisible(show);
    this.actionLabel?.setVisible(show);
  }

  // ─────────── 입력 처리 ───────────
  private hudShortcut(key: string) {
    if (!this.hudVisible || this.dialogueActive || this.photoActive) return;
    if (this.overlayOpen) return;
    Audio2.sfx('ui');
    this.openOverlay(key);
  }

  openOverlay(key: string, data: Record<string, unknown> = {}) {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    Input.locked++;
    const world = bus.listenerCount('world-pause') ? null : null;
    void world;
    bus.emit('world-pause', true);
    const hudWas = this.hudVisible;
    if (hudWas) this.setHud(false);
    this.scene.launch(key, { ...data, fromGame: true });
    this.scene.bringToTop(key);
    this.scene.get(key).events.once('shutdown', () => {
      this.overlayOpen = false;
      Input.locked = Math.max(0, Input.locked - 1);
      bus.emit('world-pause', false);
      if (hudWas && !this.hudVisible) this.setHud(true);
    });
  }

  private onAction() {
    Audio2.unlock();
    Input.lastInput = performance.now();
    if (this.idleHidden) this.showFromIdle();
    if (this.overlayOpen) return;
    if (this.photoActive) { const r = this.photoActive; this.photoActive = null; r(true); return; }
    if (this.choiceResolve) { this.pickChoice(this.choiceIndex); return; }
    if (this.dialogueActive) {
      if (!this.typing.done) { this.typing.shown = this.typing.full.length; return; }
      const r = this.advanceResolve; this.advanceResolve = null; r?.();
      return;
    }
    Input.queueAction();
  }

  private onPointerDown(p: Phaser.Input.Pointer) {
    Audio2.unlock();
    Input.lastInput = performance.now();
    if (this.idleHidden) this.showFromIdle();
    if (this.overlayOpen) return;
    if (this.isTouch && this.hudVisible && !this.dialogueActive && !this.photoActive && p.x < GAME_W * 0.55 && p.y > 50 && this.joyPointer === null) {
      this.joyPointer = p.id;
      this.joyOrigin = { x: p.x, y: p.y };
      this.joyBase.setPosition(p.x, p.y).setVisible(true);
      this.joyKnob.setPosition(p.x, p.y).setVisible(true);
      Input.joyActive = true;
      return;
    }
    if (this.dialogueActive || this.photoActive) this.onAction();
  }
  private onPointerMove(p: Phaser.Input.Pointer) {
    if (this.joyPointer !== p.id) return;
    const dx = p.x - this.joyOrigin.x, dy = p.y - this.joyOrigin.y;
    const max = 34;
    const len = Math.hypot(dx, dy);
    const k = len > max ? max / len : 1;
    this.joyKnob.setPosition(this.joyOrigin.x + dx * k, this.joyOrigin.y + dy * k);
    Input.joyX = (dx * k) / max;
    Input.joyY = (dy * k) / max;
    if (len < 5) { Input.joyX = 0; Input.joyY = 0; }
  }
  private onPointerUp(p: Phaser.Input.Pointer) {
    if (this.joyPointer !== p.id) return;
    this.joyPointer = null;
    Input.joyActive = false; Input.joyX = 0; Input.joyY = 0;
    this.joyBase.setVisible(false); this.joyKnob.setVisible(false);
  }

  // ─────────── HUD ───────────
  setHud(on: boolean, placeName?: string) {
    this.hudVisible = on;
    this.tweens.killTweensOf(this.hud);
    this.tweens.add({ targets: this.hud, alpha: on ? 1 : 0, duration: 600 });
    this.layoutTouch();
    if (on && placeName) {
      this.place.setText(placeName).setAlpha(0);
      this.tweens.add({ targets: this.place, alpha: 1, duration: 900, hold: 4200, yoyo: true });
    }
  }

  private showFromIdle() {
    this.idleHidden = false;
    this.tweens.killTweensOf(this.hud);
    this.tweens.add({ targets: this.hud, alpha: 1, duration: 400 });
    this.actionBtn.setAlpha(1); this.actionLabel.setAlpha(1);
  }

  // ─────────── 대화 ───────────
  setActors(actors: Record<string, Speaker>, cam: Phaser.Cameras.Scene2D.Camera | null) {
    this.actors = actors;
    this.cam = cam;
  }

  private resolveWho(who: string): { name: string; color: string; speaker: Speaker | null; id: string } {
    const pid = Save.d.player;
    let id = who;
    if (who === 'player') id = pid;
    if (who === 'friend') id = otherChar(pid);
    if (id === 'seeun' || id === 'hyeji') {
      const c = CHARACTERS[id as CharId];
      return { name: c.name, color: c.color, speaker: this.actors[id] ?? null, id };
    }
    if (id === 'narration') return { name: '', color: '', speaker: null, id };
    return { name: id, color: '#8a6b4b', speaker: this.actors[id] ?? null, id };
  }

  async say(lines: Line[]) {
    if (!lines.length) return;
    this.dialogueActive = true;
    Input.locked++;
    Input.clearAction();
    this.prompt.setVisible(false);
    for (const line of lines) {
      const w = this.resolveWho(line.who);
      if (w.id === 'narration' || !w.speaker) await this.showNarration(line.text, w.name);
      else await this.showBubble(w.speaker, w.name, w.color, line.text);
    }
    this.bubble.setVisible(false);
    this.narr.setVisible(false);
    this.letterbox(false);
    this.dialogueActive = false;
    Input.locked = Math.max(0, Input.locked - 1);
    Input.clearAction();
  }

  private startTyping(t: Phaser.GameObjects.Text, text: string) {
    this.typing = { full: text, shown: 0, acc: 0, done: false };
    t.setText('');
    return new Promise<void>((res) => { this.advanceResolve = res; });
  }

  private showBubble(sp: Speaker, name: string, color: string, text: string) {
    this.narr.setVisible(false);
    this.speaker = sp;
    this.bubbleText.setText(text);
    const tw = Math.min(230, Math.max(70, this.bubbleText.width));
    const th = this.bubbleText.height;
    const W = tw + 20, H = th + 18;
    const g = this.bubbleG;
    g.clear();
    g.fillStyle(INK, 1).fillRect(-1, -1, W + 2, H + 2);
    g.fillStyle(PAPER, 1).fillRect(0, 0, W, H);
    g.fillStyle(0xe8d6b4, 1).fillRect(0, H - 3, W, 3);
    g.fillStyle(INK, 1).fillTriangle(W / 2 - 7, H, W / 2 + 7, H, W / 2, H + 9);
    g.fillStyle(PAPER, 1).fillTriangle(W / 2 - 5, H - 1, W / 2 + 5, H - 1, W / 2, H + 6);
    const nameW = name.length * 12 + 12;
    g.fillStyle(Phaser.Display.Color.HexStringToColor(color).color, 1).fillRect(6, -10, nameW, 15);
    g.fillStyle(INK, 1).fillRect(6, 5, nameW, 1);
    this.bubbleName.setText(name).setPosition(12, -9);
    this.bubbleText.setPosition(10, 10);
    this.bubbleArrow.setPosition(W - 4, H - 2);
    this.bubble.setSize(W, H);
    this.bubble.setData('w', W).setData('h', H);
    this.bubble.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.bubble, alpha: 1, duration: 140 });
    this.positionBubble();
    return this.startTyping(this.bubbleText, text);
  }

  private showNarration(text: string, name: string) {
    this.bubble.setVisible(false);
    this.letterbox(true);
    this.narr.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.narr, alpha: 1, duration: 300 });
    const full = name ? `${name}  ·  ${text}` : text;
    return this.startTyping(this.narr, full);
  }

  private positionBubble() {
    if (!this.bubble.visible || !this.speaker) return;
    const w = this.bubble.getData('w') as number, h = this.bubble.getData('h') as number;
    const s = this.worldToScreen(this.speaker, 36);
    const x = Phaser.Math.Clamp(s.x - w / 2, 6, GAME_W - w - 6);
    const y = Phaser.Math.Clamp(s.y - h - 12, 22, GAME_H - h - 20);
    this.bubble.setPosition(Math.round(x), Math.round(y));
  }

  worldToScreen(sp: Speaker, headOffset = 0) {
    const cam = this.cam;
    if (!cam) return { x: GAME_W / 2, y: GAME_H / 2 };
    const wx = sp.x, wy = sp.y - headOffset;
    return {
      x: (wx - cam.worldView.x) * cam.zoom,
      y: (wy - cam.worldView.y) * cam.zoom,
    };
  }

  /** 선택지 */
  ask(question: string | null, options: string[]): Promise<number> {
    return new Promise(async (res) => {
      this.dialogueActive = true;
      Input.locked++;
      this.prompt.setVisible(false);
      if (question) {
        this.letterbox(true);
        this.narr.setText(question).setVisible(true).setAlpha(1);
        this.narr.setY(GAME_H - 80);
      }
      this.choiceBox.removeAll(true);
      this.choiceTexts = [];
      const baseY = GAME_H - 54 + (question ? 10 : 0);
      const totalW = options.reduce((a, o) => a + o.length * 12 + 40, 0);
      let x = GAME_W / 2 - totalW / 2;
      options.forEach((o, i) => {
        const w = o.length * 12 + 28;
        const bg = this.add.rectangle(x, baseY, w, 22, PAPER).setOrigin(0, 0.5).setStrokeStyle(2, INK).setInteractive({ useHandCursor: true });
        const t = this.add.text(x + w / 2, baseY, o, { fontFamily: FONT, fontSize: '12px', color: '#2a1d23' }).setOrigin(0.5);
        bg.on('pointerover', () => { this.choiceIndex = i; this.refreshChoice(); });
        bg.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => { e.stopPropagation(); this.pickChoice(i); });
        this.choiceBox.add([bg, t]);
        this.choiceTexts.push(t);
        t.setData('bg', bg);
        x += w + 12;
      });
      this.choiceBox.setVisible(true);
      this.choiceIndex = 0;
      this.refreshChoice();
      this.choiceResolve = (i) => {
        this.choiceBox.setVisible(false);
        this.narr.setVisible(false).setY(GAME_H - 46);
        this.letterbox(false);
        this.dialogueActive = false;
        Input.locked = Math.max(0, Input.locked - 1);
        Input.clearAction();
        res(i);
      };
    });
  }
  private refreshChoice() {
    this.choiceTexts.forEach((t, i) => {
      const bg = t.getData('bg') as Phaser.GameObjects.Rectangle;
      bg.setFillStyle(i === this.choiceIndex ? 0xd9798b : PAPER);
      t.setColor(i === this.choiceIndex ? '#fff8ec' : '#2a1d23');
    });
  }
  private moveChoice(d: number) {
    if (!this.choiceResolve) return;
    this.choiceIndex = (this.choiceIndex + d + this.choiceTexts.length) % this.choiceTexts.length;
    this.refreshChoice();
    Audio2.sfx('ui', { vol: 0.5 });
  }
  private pickChoice(i: number) {
    const r = this.choiceResolve;
    this.choiceResolve = null;
    Audio2.sfx('ui');
    r?.(i);
  }

  letterbox(on: boolean) {
    this.tweens.killTweensOf([this.barTop, this.barBot]);
    this.tweens.add({ targets: this.barTop, y: on ? 0 : -30, duration: 500, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.barBot, y: on ? GAME_H - 30 : GAME_H, duration: 500, ease: 'Sine.inOut' });
  }

  // ─────────── 상호작용 안내 ───────────
  showPrompt(target: Speaker | null, label = '') {
    this.promptTarget = target;
    if (!target || this.dialogueActive || this.photoActive) { this.prompt.setVisible(false); this.actionLabel.setText('확인'); return; }
    this.promptText.setText(label);
    this.prompt.setVisible(true);
    this.actionLabel.setText(label.length <= 4 ? label : '확인');
  }

  // ─────────── 아이템 획득 ───────────
  itemGet(id: string) {
    const item = ITEM_MAP[id];
    if (!item) return Promise.resolve();
    this.toastQueue = this.toastQueue.then(async () => {
      Audio2.sfx('item');
      const c = this.add.container(GAME_W / 2, 70).setDepth(780).setAlpha(0);
      const W = 300, H = 96;
      const g = this.add.graphics();
      g.fillStyle(0x0b0a10, 0.35).fillRect(-W / 2 + 4, -H / 2 + 4, W, H);
      g.fillStyle(PAPER, 1).fillRect(-W / 2, -H / 2, W, H);
      g.lineStyle(2, INK, 1).strokeRect(-W / 2, -H / 2, W, H);
      g.fillStyle(0xd9798b, 0.75).fillRect(-30, -H / 2 - 6, 60, 12);
      for (let y = -H / 2 + 26; y < H / 2 - 4; y += 14) g.lineStyle(1, 0xe2d2b0, 1).lineBetween(-W / 2 + 74, y, W / 2 - 10, y);
      const icon = this.add.image(-W / 2 + 40, 0, 'icon-' + item.icon).setScale(3);
      const label = this.add.text(-W / 2 + 76, -H / 2 + 10, '새로운 추억을 얻었어요', { fontFamily: FONT, fontSize: '11px', color: '#a8566a' });
      const name = this.add.text(-W / 2 + 76, -H / 2 + 26, item.name, { fontFamily: FONT_BOLD, fontSize: '13px', color: '#2a1d23' });
      const mem = this.add.text(-W / 2 + 76, -H / 2 + 46, item.memory, { fontFamily: FONT, fontSize: '11px', color: '#5a4038', lineSpacing: 3, wordWrap: { width: W - 90, useAdvancedWrap: true } });
      c.add([g, icon, label, name, mem]);
      for (let i = 0; i < 8; i++) {
        const s = this.add.sprite(-W / 2 + 40 + Phaser.Math.Between(-22, 22), Phaser.Math.Between(-22, 22), 'sparkle', 0).setScale(2);
        c.add(s);
        this.tweens.addCounter({ from: 0, to: 3, duration: 500, delay: i * 90, yoyo: true, onUpdate: (tw) => s.setFrame(Math.floor(tw.getValue() ?? 0)), onComplete: () => s.destroy() });
      }
      this.tweens.add({ targets: c, alpha: 1, y: 78, duration: 400, ease: 'Back.out' });
      this.tweens.add({ targets: icon, angle: { from: -8, to: 8 }, yoyo: true, repeat: 3, duration: 300 });
      await wait(this, 4600);
      this.tweens.add({ targets: c, alpha: 0, y: 64, duration: 500, onComplete: () => c.destroy() });
      await wait(this, 300);
    });
    return this.toastQueue;
  }

  toast(text: string, ms = 2600) {
    const t = this.add.text(GAME_W / 2, 54, text, { fontFamily: FONT, fontSize: '12px', color: '#fff8ec', backgroundColor: '#2a1d23', padding: { x: 8, y: 4 } }).setOrigin(0.5).setDepth(790).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 300, hold: ms, yoyo: true, onComplete: () => t.destroy() });
  }

  // ─────────── 화면 전환 ───────────
  fadeOut(ms = 1200) {
    return new Promise<void>((res) => {
      this.tweens.killTweensOf(this.fader);
      this.tweens.add({ targets: this.fader, alpha: 1, duration: ms, ease: 'Sine.in', onComplete: () => res() });
    });
  }
  fadeIn(ms = 1400) {
    return new Promise<void>((res) => {
      this.tweens.killTweensOf(this.fader);
      this.tweens.add({ targets: this.fader, alpha: 0, duration: ms, ease: 'Sine.out', onComplete: () => res() });
    });
  }
  setBlack() { this.tweens.killTweensOf(this.fader); this.fader.setAlpha(1); }

  async chapterCard(step: ChapterStep) {
    const items: Phaser.GameObjects.Text[] = [];
    const n = this.add.text(GAME_W / 2, GAME_H / 2 - 34, step.number, { fontFamily: FONT, fontSize: '12px', color: '#d9798b' }).setOrigin(0.5);
    const t = this.add.text(GAME_W / 2, GAME_H / 2 - 6, step.title, { fontFamily: FONT_BOLD, fontSize: '22px', color: '#f3e6cc' }).setOrigin(0.5);
    const s = this.add.text(GAME_W / 2, GAME_H / 2 + 24, step.subtitle, { fontFamily: FONT, fontSize: '11px', color: '#a89a88' }).setOrigin(0.5);
    items.push(n, t, s);
    items.forEach((o, i) => { o.setDepth(860).setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 1100, delay: i * 350 }); });
    const line = this.add.rectangle(GAME_W / 2, GAME_H / 2 + 10, 0, 1, 0xd9798b).setDepth(860);
    this.tweens.add({ targets: line, width: 140, duration: 1400, delay: 300 });
    await wait(this, 3200);
    items.forEach((o) => this.tweens.add({ targets: o, alpha: 0, duration: 900 }));
    this.tweens.add({ targets: line, alpha: 0, duration: 900 });
    await wait(this, 950);
    items.forEach((o) => o.destroy());
    line.destroy();
  }

  /** 큰 글씨 한 줄 (컷신 자막) */
  async caption(text: string, ms = 3000, y = GAME_H / 2, size = 14) {
    const t = this.add.text(GAME_W / 2, y, text, { fontFamily: FONT, fontSize: `${size}px`, color: '#f3e6cc', align: 'center', lineSpacing: 8, stroke: '#0b0a10', strokeThickness: 3 }).setOrigin(0.5).setDepth(870).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 1000 });
    await wait(this, ms);
    this.tweens.add({ targets: t, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    await wait(this, 900);
  }

  // ─────────── 사진 모드 ───────────
  photoMode(): Promise<string | null> {
    return new Promise((res) => {
      Input.locked++;
      this.prompt.setVisible(false);
      const vf = this.viewfinder;
      vf.clear();
      const m = 26, L = 22;
      vf.lineStyle(2, CREAM, 0.95);
      [[m, m, 1, 1], [GAME_W - m, m, -1, 1], [m, GAME_H - m, 1, -1], [GAME_W - m, GAME_H - m, -1, -1]].forEach(([x, y, sx, sy]) => {
        vf.lineBetween(x, y, x + L * sx, y); vf.lineBetween(x, y, x, y + L * sy);
      });
      vf.lineStyle(1, CREAM, 0.5).strokeCircle(GAME_W / 2, GAME_H / 2, 10);
      vf.fillStyle(0xd9798b, 1).fillCircle(m + 10, m + 30, 3);
      vf.setVisible(true);
      this.vfHint.setText(this.isTouch ? '버튼을 누르면 찰칵 · 화면 밖을 누르면 취소' : 'E / Space 찰칵   ·   Esc 취소').setVisible(true);
      this.hud.setAlpha(0);
      this.actionLabel.setText('찰칵');
      this.photoActive = async (shoot) => {
        vf.setVisible(false);
        this.vfHint.setVisible(false);
        if (!shoot) {
          Input.locked = Math.max(0, Input.locked - 1);
          this.hud.setAlpha(this.hudVisible ? 1 : 0);
          res(null);
          return;
        }
        this.grain.setVisible(Save.d.settings.grain);
        await wait(this, 40);
        const data = await this.snapshot();
        Audio2.sfx('shutter');
        const flash = this.add.rectangle(0, 0, GAME_W, GAME_H, 0xffffff).setOrigin(0).setDepth(880);
        this.tweens.add({ targets: flash, alpha: 0, duration: 700, onComplete: () => flash.destroy() });
        if (data) await this.showPolaroid(data);
        Input.locked = Math.max(0, Input.locked - 1);
        this.hud.setAlpha(this.hudVisible ? 1 : 0);
        this.actionLabel.setText('확인');
        res(data);
      };
    });
  }

  private snapshot(): Promise<string | null> {
    return new Promise((res) => {
      try {
        this.game.renderer.snapshot((img) => {
          try {
            const c = document.createElement('canvas');
            c.width = 320; c.height = 180;
            const g = c.getContext('2d')!;
            g.imageSmoothingEnabled = false;
            g.drawImage(img as HTMLImageElement, 0, 0, 320, 180);
            res(c.toDataURL('image/jpeg', 0.78));
          } catch { res(null); }
        }, 'image/png');
      } catch { res(null); }
    });
  }

  private async showPolaroid(data: string) {
    const key = 'snap-' + Date.now();
    await new Promise<void>((r) => {
      this.textures.once('addtexture-' + key, () => r());
      this.textures.addBase64(key, data);
      window.setTimeout(r, 800);
    });
    if (!this.textures.exists(key)) return;
    const c = this.add.container(GAME_W - 120, GAME_H + 120).setDepth(790).setAngle(6);
    const frame = this.add.rectangle(0, 0, 176, 120, 0xfffaf0).setStrokeStyle(2, INK);
    const img = this.add.image(0, -10, key).setDisplaySize(160, 90).setTint(0x000000);
    const tape = this.add.rectangle(0, -62, 50, 12, 0xd9798b, 0.75);
    const cap = this.add.text(0, 44, '추억 앨범에 저장됨', { fontFamily: FONT, fontSize: '10px', color: '#5a4038' }).setOrigin(0.5);
    c.add([frame, img, tape, cap]);
    this.tweens.add({ targets: c, y: GAME_H - 90, angle: -3, duration: 650, ease: 'Back.out' });
    this.tweens.addCounter({ from: 0, to: 255, duration: 2200, delay: 400, onUpdate: (tw) => { const v = Math.floor(tw.getValue() ?? 0); img.setTint(Phaser.Display.Color.GetColor(v, v, Math.min(255, v + 10))); } });
    await wait(this, 3400);
    this.tweens.add({ targets: c, y: GAME_H + 140, angle: 10, duration: 600, ease: 'Sine.in', onComplete: () => { c.destroy(); this.textures.remove(key); } });
  }

  update(_t: number, dt: number) {
    if (this.grain.visible) this.grain.setTilePosition(Math.floor(Math.random() * 128), Math.floor(Math.random() * 128));
    // 타이핑
    if (!this.typing.done) {
      const speed = [22, 38, 70][Save.d.settings.textSpeed] ?? 38;
      this.typing.acc += (dt / 1000) * speed;
      const prev = Math.floor(this.typing.shown);
      this.typing.shown = Math.min(this.typing.full.length, this.typing.shown + (dt / 1000) * speed);
      const n = Math.floor(this.typing.shown);
      const target = this.narr.visible && !this.bubble.visible ? this.narr : this.bubbleText;
      if (n !== prev) {
        target.setText(this.typing.full.slice(0, n));
        if (n % 3 === 0) Audio2.sfx('blip', { vol: 0.6 });
      }
      if (n >= this.typing.full.length) { target.setText(this.typing.full); this.typing.done = true; }
      this.bubbleArrow.setVisible(this.typing.done);
    }
    this.positionBubble();
    // 안내 위치
    if (this.prompt.visible && this.promptTarget) {
      const s = this.worldToScreen(this.promptTarget, 0);
      this.prompt.x = Math.round(Phaser.Math.Clamp(s.x - this.promptText.width / 2 - 6, 14, GAME_W - this.promptText.width - 30));
      const baseY = Math.round(Phaser.Math.Clamp(s.y, 40, GAME_H - 30));
      if (Math.abs(this.prompt.getData('by') - baseY) > 0.5 || this.prompt.getData('by') === undefined) { this.prompt.setData('by', baseY); this.prompt.y = baseY; }
    }
    // 감상 모드: 오래 가만히 있으면 UI가 사라진다
    if (this.hudVisible && !this.idleHidden && !this.dialogueActive && !this.overlayOpen && Input.idleMs() > 10000) {
      this.idleHidden = true;
      this.tweens.add({ targets: this.hud, alpha: 0, duration: 2000 });
      this.tweens.add({ targets: [this.actionBtn, this.actionLabel], alpha: 0, duration: 2000 });
      this.prompt.setVisible(false);
    }
    if (this.idleHidden && Input.idleMs() < 200) this.showFromIdle();
  }

  get isIdleHidden() { return this.idleHidden; }
}
