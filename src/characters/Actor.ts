import Phaser from 'phaser';
import { D } from '../core/constants';
import { Audio2 } from '../systems/AudioSystem';

export type Facing = 'down' | 'up' | 'left' | 'right';
export type Pose = 'idle' | 'walk' | 'run' | 'sit' | 'photo' | 'wave';

/**
 * 걷고, 앉고, 사진 찍고, 손 흔드는 캐릭터(플레이어/친구/행인 공용).
 * 발 위치가 (x, y) — origin (0.5, 1).
 */
export class Actor extends Phaser.GameObjects.Sprite {
  sheet: string;
  facing: Facing = 'down';
  pose: Pose = 'idle';
  shadow: Phaser.GameObjects.Image;
  footsteps: 'stone' | 'tile' | 'wood' | null = null;
  private target: { x: number; y: number; speed: number; resolve: () => void } | null = null;
  lastMove = 0;
  depthBias = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, sheet: string) {
    super(scene, x, y, sheet, 0);
    this.sheet = sheet;
    this.setOrigin(0.5, 1);
    scene.add.existing(this);
    this.shadow = scene.add.image(x, y, 'shadow').setOrigin(0.5, 0.6);
    this.on(Phaser.Animations.Events.ANIMATION_UPDATE, (_a: unknown, frame: Phaser.Animations.AnimationFrame) => {
      if (!this.footsteps) return;
      if (this.pose !== 'walk' && this.pose !== 'run') return;
      const col = Number(frame.textureFrame) % 9;
      if (col === 0 || col === 2) Audio2.sfx('step', { vol: this.pose === 'run' ? 0.9 : 0.6, surface: this.footsteps });
    });
    this.applyAnim();
  }

  private dirRow(): 'down' | 'up' | 'side' {
    return this.facing === 'left' || this.facing === 'right' ? 'side' : this.facing;
  }

  applyAnim() {
    const key = `${this.sheet}-${this.pose}-${this.dirRow()}`;
    this.setFlipX(this.facing === 'left');
    if (this.anims.currentAnim?.key !== key && this.scene.anims.exists(key)) this.play(key, true);
  }

  face(f: Facing) {
    if (this.facing === f) return;
    this.facing = f;
    this.applyAnim();
  }
  faceToward(x: number, y: number) {
    const dx = x - this.x, dy = y - this.y;
    if (Math.abs(dx) > Math.abs(dy) * 1.2) this.face(dx < 0 ? 'left' : 'right');
    else this.face(dy < 0 ? 'up' : 'down');
  }
  setPose(p: Pose, f?: Facing) {
    if (f) this.facing = f;
    this.pose = p;
    this.applyAnim();
  }

  /** 이동 벡터로 애니메이션 갱신 (위치는 씬이 옮김) */
  motion(vx: number, vy: number, run: boolean) {
    const moving = Math.abs(vx) + Math.abs(vy) > 0.01;
    if (moving) {
      if (Math.abs(vx) > Math.abs(vy) * 0.8) this.facing = vx < 0 ? 'left' : 'right';
      else this.facing = vy < 0 ? 'up' : 'down';
      this.pose = run ? 'run' : 'walk';
      this.lastMove = this.scene.time.now;
    } else if (this.pose === 'walk' || this.pose === 'run') {
      this.pose = 'idle';
    }
    this.applyAnim();
  }

  /** 지정 위치까지 걸어가기 (컷신용) */
  walkTo(x: number, y: number, speed = 48): Promise<void> {
    return new Promise((resolve) => {
      if (this.target) this.target.resolve();
      this.target = { x, y, speed, resolve };
    });
  }
  get autoWalking() { return !!this.target; }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (this.target) {
      const dx = this.target.x - this.x, dy = this.target.y - this.y;
      const dist = Math.hypot(dx, dy);
      const step = (this.target.speed * delta) / 1000;
      if (dist <= step + 0.1) {
        this.setPosition(this.target.x, this.target.y);
        const r = this.target.resolve;
        this.target = null;
        this.motion(0, 0, false);
        r();
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.motion(dx, dy, this.target.speed > 70);
      }
    }
    this.shadow.setPosition(this.x, this.y - (this.pose === 'sit' ? 0 : 0));
    this.shadow.setVisible(this.visible);
    this.shadow.setAlpha(this.alpha);
    this.setDepth(D.ACTORS + this.y + this.depthBias);
    this.shadow.setDepth(D.ACTORS + this.y - 30);
  }

  destroy(fromScene?: boolean) {
    this.shadow?.destroy();
    super.destroy(fromScene);
  }
}
