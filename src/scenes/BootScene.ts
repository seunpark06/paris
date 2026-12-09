import Phaser from 'phaser';
import { buildCharacterSheet, registerCharacterAnims, randomLook, buildBuskerSheet } from '../art/characterArt';
import { buildEnvTextures, buildExtraTiles } from '../art/envArt';
import { buildItemTextures } from '../art/itemArt';
import { buildInteriorTextures } from '../art/interiorArt';
import { CHARACTERS } from '../data/characters';
import { rng } from '../core/util';
import { Save } from '../systems/SaveSystem';
import { Audio2 } from '../systems/AudioSystem';

export const NPC_COUNT = 10;

/** 모든 픽셀 아트를 코드로 그려 텍스처로 등록한다 */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    Save.load();
    Audio2.setVolumes(Save.d.settings.music, Save.d.settings.sfx);
    buildEnvTextures(this);
    buildExtraTiles(this);
    buildItemTextures(this);
    buildInteriorTextures(this);
    buildCharacterSheet(this, 'seeun', CHARACTERS.seeun.look);
    buildCharacterSheet(this, 'hyeji', CHARACTERS.hyeji.look);
    registerCharacterAnims(this, 'seeun');
    registerCharacterAnims(this, 'hyeji');
    const r = rng(2024);
    for (let i = 0; i < NPC_COUNT; i++) {
      buildCharacterSheet(this, 'npc' + i, randomLook(r));
      registerCharacterAnims(this, 'npc' + i);
    }
    buildBuskerSheet(this, 'busker', randomLook(rng(99)));
    this.anims.create({ key: 'busker-play', frames: this.anims.generateFrameNumbers('busker', { frames: [0, 1, 2, 1, 0, 1, 2, 3] }), frameRate: 6, repeat: -1 });
    this.anims.create({ key: 'flame', frames: this.anims.generateFrameNumbers('flame', { start: 0, end: 2 }), frameRate: 7, repeat: -1 });
    this.anims.create({ key: 'cat-tail', frames: this.anims.generateFrameNumbers('cat', { frames: [0, 1, 2, 1, 0, 3] }), frameRate: 3, repeat: -1 });
    this.anims.create({ key: 'tree-sway', frames: this.anims.generateFrameNumbers('tree', { frames: [0, 1, 2, 1] }), frameRate: 1.4, repeat: -1 });
    this.anims.create({ key: 'pigeon-peck', frames: this.anims.generateFrameNumbers('pigeon', { frames: [0, 0, 1, 0, 1, 0, 0, 0] }), frameRate: 4, repeat: -1 });
    this.anims.create({ key: 'sparkle-loop', frames: this.anims.generateFrameNumbers('sparkle', { frames: [0, 1, 2, 3, 2, 1, 0, 0, 0, 0] }), frameRate: 10, repeat: -1 });
    this.anims.create({ key: 'note-float', frames: this.anims.generateFrameNumbers('note', { frames: [0, 1] }), frameRate: 2, repeat: -1 });

    this.scene.launch('UI');
    document.getElementById('boot-screen')?.classList.add('hidden');
    const q = new URLSearchParams(location.search);
    const dev = q.get('scene');
    if (dev) {
      // 개발/검증용: ?scene=Eiffel&tod=night
      Save.d.started = true;
      this.scene.start(dev, { free: q.get('free') === '1', tod: q.get('tod') ?? undefined, mode: q.get('mode') ?? undefined, stepIndex: q.get('step') ? Number(q.get('step')) : undefined });
    } else this.scene.start('Title');
    this.scene.bringToTop('UI');
  }
}
