import Phaser from 'phaser';
import { FONT, FONT_BOLD } from '../core/constants';
import { OverlayBase, paperTexture, stamp, INK } from './OverlayBase';
import { ITEMS } from '../data/items';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';

const CH_LABEL: Record<string, string> = { ch1: 'Chapter 01 · 공항', ch2: 'Chapter 02 · 에펠탑', ch3: 'Chapter 03 · 전망대', ch4: 'Chapter 04 · 몽마르트르', ch5: 'Chapter 05 · 성당', ch6: 'Chapter 06 · 평범한 하루', final: 'Final · 돌아가는 날' };

/** 빈티지 여행 일기장: 모은 추억(아이템)과 소원 노트 */
export class DiaryOverlay extends OverlayBase {
  private slots: { c: Phaser.GameObjects.Container; id: string }[] = [];
  private sel = 0;
  private right!: Phaser.GameObjects.Container;
  private mode: 'item' | 'wish' = 'item';

  constructor() { super('Diary'); this.toggleKey = 'B'; }

  build() {
    this.slots = [];
    this.mode = 'item';
    const R = this.root;
    // 가죽 표지 + 양쪽 페이지
    const cover = this.add.rectangle(320, 182, 584, 318, 0x5a3626).setStrokeStyle(2, 0x2a1d23);
    const coverIn = this.add.rectangle(320, 182, 574, 308, 0x6e4230);
    R.add([cover, coverIn]);
    paperTexture(this, 'diaryPageL', 276, 296, 21);
    paperTexture(this, 'diaryPageR', 276, 296, 33);
    R.add(this.add.image(42, 34, 'diaryPageL').setOrigin(0));
    R.add(this.add.image(322, 34, 'diaryPageR').setOrigin(0));
    const spine = this.add.rectangle(320, 182, 6, 300, 0x4a2c1e);
    R.add(spine);
    // 리본 책갈피
    R.add(this.add.rectangle(590, 34, 8, 330, 0xb84a46).setOrigin(0.5, 0));

    // 왼쪽: 모은 추억
    const got = ITEMS.filter((i) => Save.hasItem(i.id)).length;
    R.add(this.add.text(62, 52, '우리의 여행 가방', { fontFamily: FONT_BOLD, fontSize: '15px', color: INK }));
    R.add(this.add.text(62, 74, `모은 추억 ${got} / ${ITEMS.length}`, { fontFamily: FONT, fontSize: '11px', color: '#7a5e48' }));
    // 수집률 (작은 도장 줄)
    for (let i = 0; i < ITEMS.length; i++) {
      R.add(this.add.circle(200 + i * 11, 80, 4, i < got ? 0xb84a46 : 0xdcc8a4).setStrokeStyle(1, 0x8a7258, 0.6));
    }
    ITEMS.forEach((it, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      const x = 82 + col * 50, y = 124 + row * 70;
      const has = Save.hasItem(it.id);
      const c = this.add.container(x, y);
      const frame = this.add.rectangle(0, 0, 42, 42, 0xfbf3e1, has ? 1 : 0.4).setStrokeStyle(1, 0x8a7258, 0.8);
      const icon = this.add.image(0, 0, 'icon-' + it.icon).setScale(2);
      if (!has) icon.setTint(0x2a1d23).setAlpha(0.15);
      const name = this.add.text(0, 26, has ? it.name : '?', { fontFamily: FONT, fontSize: '8px', color: has ? INK : '#a8967e', align: 'center', wordWrap: { width: 50 } }).setOrigin(0.5, 0);
      c.add([frame, icon, name]);
      const z = this.add.zone(0, 8, 48, 60).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => { this.sel = i; this.mode = 'item'; this.refresh(); Audio2.sfx('ui', { vol: 0.4 }); });
      c.add(z);
      R.add(c);
      this.slots.push({ c, id: it.id });
    });
    R.add(this.add.text(62, 290, '모으지 못한 추억이 있어도 엔딩은 볼 수 있어요.\n천천히, 원하는 만큼만.', { fontFamily: FONT, fontSize: '9px', color: '#8a7258', lineSpacing: 3 }));

    // 오른쪽 페이지
    this.right = this.add.container(0, 0);
    R.add(this.right);
    const tabItem = this.add.text(350, 304, '추억 이야기', { fontFamily: FONT, fontSize: '10px', color: INK, backgroundColor: '#ead08a', padding: { x: 6, y: 3 } }).setInteractive({ useHandCursor: true });
    const tabWish = this.add.text(430, 304, '소원 노트', { fontFamily: FONT, fontSize: '10px', color: INK, backgroundColor: '#e8a0aa', padding: { x: 6, y: 3 } }).setInteractive({ useHandCursor: true });
    tabItem.on('pointerdown', () => { this.mode = 'item'; this.refresh(); Audio2.sfx('page', { vol: 0.4 }); });
    tabWish.on('pointerdown', () => { this.mode = 'wish'; this.refresh(); Audio2.sfx('page', { vol: 0.4 }); });
    R.add([tabItem, tabWish]);

    const kb = this.input.keyboard!;
    const nav = (d: number) => { this.mode = 'item'; this.sel = (this.sel + d + ITEMS.length) % ITEMS.length; this.refresh(); Audio2.sfx('ui', { vol: 0.3 }); };
    kb.on('keydown-LEFT', () => nav(-1)); kb.on('keydown-A', () => nav(-1));
    kb.on('keydown-RIGHT', () => nav(1)); kb.on('keydown-D', () => nav(1));
    kb.on('keydown-UP', () => nav(-5)); kb.on('keydown-W', () => nav(-5));
    kb.on('keydown-DOWN', () => nav(5)); kb.on('keydown-S', () => nav(5));
    kb.on('keydown-TAB', (e: KeyboardEvent) => { e.preventDefault(); this.mode = this.mode === 'item' ? 'wish' : 'item'; this.refresh(); });
    this.sel = Math.max(0, ITEMS.findIndex((i) => Save.hasItem(i.id)));
    this.refresh();
  }

  private refresh() {
    this.slots.forEach((s, i) => (s.c.list[0] as Phaser.GameObjects.Rectangle).setStrokeStyle(i === this.sel && this.mode === 'item' ? 2 : 1, i === this.sel && this.mode === 'item' ? 0xb84a46 : 0x8a7258, 0.9));
    const R = this.right;
    R.removeAll(true);
    if (this.mode === 'wish') return this.wishPage();
    const it = ITEMS[this.sel];
    const has = Save.hasItem(it.id);
    R.add(this.add.text(346, 52, CH_LABEL[it.chapter] ?? '', { fontFamily: FONT, fontSize: '10px', color: '#8a7258' }));
    const frame = this.add.rectangle(460, 130, 96, 96, 0xfbf3e1).setStrokeStyle(1, 0x8a7258);
    R.add(frame);
    R.add(this.add.image(460, 104 - 8, 'tapeYellow').setAngle(4).setScale(1.4, 1));
    const icon = this.add.image(460, 130, 'icon-' + it.icon).setScale(4);
    if (!has) icon.setTint(0x2a1d23).setAlpha(0.12);
    R.add(icon);
    R.add(this.add.text(346, 194, has ? it.name : '아직 찾지 못한 추억', { fontFamily: FONT_BOLD, fontSize: '13px', color: INK }));
    R.add(this.add.text(346, 218, has ? it.memory : '여행 어딘가에서 반짝이며 기다리고 있어요.', { fontFamily: FONT, fontSize: '10px', color: '#4a3a34', wordWrap: { width: 236, useAdvancedWrap: true }, lineSpacing: 5 }));
    if (has) R.add(stamp(this, 556, 70, 'SOUVENIR', 0xb84a46, 22, 12));
  }

  private wishPage() {
    const R = this.right;
    R.add(this.add.text(346, 52, '소원 노트', { fontFamily: FONT_BOLD, fontSize: '14px', color: INK }));
    R.add(this.add.text(346, 74, '성당에서 적어 둔 소원. 이 기기에만 저장되고 어디에도 전송되지 않아요.', { fontFamily: FONT, fontSize: '9px', color: '#8a7258', wordWrap: { width: 240, useAdvancedWrap: true } }));
    const ws = [...Save.d.wishes].reverse().slice(0, 4);
    if (!ws.length) {
      R.add(this.add.text(346, 120, '(아직 적은 소원이 없어요)', { fontFamily: FONT, fontSize: '11px', color: '#a8967e' }));
      return;
    }
    let y = 104;
    ws.forEach((w) => {
      const d = new Date(w.time);
      const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
      R.add(this.add.text(346, y, date, { fontFamily: FONT, fontSize: '9px', color: '#b84a46' }));
      const t = this.add.text(346, y + 14, w.text.length > 90 ? w.text.slice(0, 90) + '…' : w.text, { fontFamily: FONT, fontSize: '10px', color: INK, wordWrap: { width: 236, useAdvancedWrap: true }, lineSpacing: 3 });
      R.add(t);
      y += 22 + t.height + 8;
    });
    if (Save.d.wishes.length > 4) R.add(this.add.text(346, 286, `외 ${Save.d.wishes.length - 4}개의 소원`, { fontFamily: FONT, fontSize: '9px', color: '#8a7258' }));
  }
}
