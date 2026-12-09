import Phaser from 'phaser';
import { STORY } from '../data/chapters';
import { Save } from './SaveSystem';
import { UIScene } from '../scenes/UIScene';
import { Input } from './InputState';

const OVERLAYS = ['MapOverlay', 'Diary', 'Album', 'Settings'];

/** 장면 전환 — 영화처럼 천천히 어두워졌다가 밝아진다 */
export const Flow = {
  busy: false,

  async goStep(from: Phaser.Scene, index: number) {
    if (this.busy) return;
    this.busy = true;
    const step = STORY[Math.max(0, Math.min(STORY.length - 1, index))];
    Save.d.step = index;
    Save.save();
    const UI = UIScene.I;
    UI.setHud(false);
    UI.showPrompt(null);
    await UI.fadeOut(1300);
    OVERLAYS.forEach((k) => from.scene.isActive(k) && from.scene.stop(k));
    if (step.card) await UI.chapterCard(step);
    Input.locked = 0;
    this.busy = false;
    from.scene.start(step.scene, { ...(step.data ?? {}), stepIndex: index });
    from.scene.bringToTop('UI');
  },

  next(from: Phaser.Scene) {
    return this.goStep(from, Save.d.step + 1);
  },

  async travel(from: Phaser.Scene, sceneKey: string, data: Record<string, unknown>) {
    if (this.busy) return;
    this.busy = true;
    const UI = UIScene.I;
    UI.setHud(false);
    UI.showPrompt(null);
    await UI.fadeOut(1100);
    OVERLAYS.forEach((k) => from.scene.isActive(k) && from.scene.stop(k));
    // 현재 월드 씬 정지
    from.scene.manager.getScenes(false).forEach((s) => {
      const k = s.scene.key;
      const live = s.sys.isActive() || s.sys.isPaused() || s.sys.isSleeping();
      if (live && k !== 'UI' && k !== from.scene.key && !OVERLAYS.includes(k)) s.scene.stop();
    });
    Input.locked = 0;
    this.busy = false;
    from.scene.start(sceneKey, data);
    from.scene.bringToTop('UI');
  },
};
