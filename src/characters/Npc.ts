import Phaser from 'phaser';
import { Actor, type Facing } from './Actor';

export type NpcBehavior =
  | { kind: 'wander'; x0: number; x1: number; y0?: number; y1?: number; speed?: number }
  | { kind: 'stand'; face: Facing; wave?: boolean }
  | { kind: 'sit'; face: Facing }
  | { kind: 'sway'; face: Facing }; // 음악에 맞춰 살랑

/** 거리를 오가는 행인 */
export class Npc extends Actor {
  behavior: NpcBehavior;
  private nextAt = 0;
  private baseY: number;

  constructor(scene: Phaser.Scene, x: number, y: number, sheet: string, behavior: NpcBehavior) {
    super(scene, x, y, sheet);
    this.behavior = behavior;
    this.baseY = y;
    this.depthBias = -0.1;
    if (behavior.kind === 'stand') this.setPose(behavior.wave ? 'wave' : 'idle', behavior.face);
    if (behavior.kind === 'sit') this.setPose('sit', behavior.face);
    if (behavior.kind === 'sway') this.setPose('idle', behavior.face);
    this.nextAt = scene.time.now + Math.random() * 3000;
    if (this.anims.currentAnim) this.anims.setProgress(Math.random());
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    const b = this.behavior;
    if (b.kind === 'wander' && !this.autoWalking && time > this.nextAt) {
      if (Math.random() < 0.35) {
        this.nextAt = time + 1500 + Math.random() * 3000;
        this.setPose('idle');
      } else {
        const tx = b.x0 + Math.random() * (b.x1 - b.x0);
        const ty = b.y0 !== undefined && b.y1 !== undefined ? b.y0 + Math.random() * (b.y1 - b.y0) : this.baseY;
        this.walkTo(tx, ty, b.speed ?? 22).then(() => { this.nextAt = this.scene.time.now + 800 + Math.random() * 2500; });
      }
    }
    if (b.kind === 'sway') {
      this.y = this.baseY + (Math.sin(time / 420 + this.x) > 0.6 ? -1 : 0);
    }
  }
}
