import Phaser from 'phaser';

/**
 * 키보드(방향키/WASD, E/Space, Shift) 와 모바일 가상 조이스틱을 하나로 합친 입력 상태.
 * UI 씬의 조이스틱이 joyX/joyY 를 채우고, 월드 씬은 vec() 만 읽으면 된다.
 */
class InputHub {
  joyX = 0;
  joyY = 0;
  joyActive = false;
  private actionQueued = false;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private scene: Phaser.Scene | null = null;
  lastInput = 0;
  locked = 0; // 대화/오버레이 중이면 > 0

  bind(scene: Phaser.Scene) {
    this.scene = scene;
    const kb = scene.input.keyboard;
    if (!kb) return;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = kb.addKeys({
      up: K.UP, down: K.DOWN, left: K.LEFT, right: K.RIGHT,
      w: K.W, a: K.A, s: K.S, d: K.D, shift: K.SHIFT,
    }, false) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown', () => { this.lastInput = performance.now(); });
  }

  vec(): { x: number; y: number; run: boolean } {
    if (this.locked > 0) return { x: 0, y: 0, run: false };
    const k = this.keys;
    let x = 0, y = 0;
    if (k.left?.isDown || k.a?.isDown) x -= 1;
    if (k.right?.isDown || k.d?.isDown) x += 1;
    if (k.up?.isDown || k.w?.isDown) y -= 1;
    if (k.down?.isDown || k.s?.isDown) y += 1;
    let run = !!k.shift?.isDown;
    if (this.joyActive) {
      x = this.joyX; y = this.joyY;
      run = Math.hypot(x, y) > 0.92;
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    if (len > 0.1) this.lastInput = performance.now();
    return { x, y, run };
  }

  queueAction() { this.actionQueued = true; this.lastInput = performance.now(); }
  consumeAction() {
    const a = this.actionQueued;
    this.actionQueued = false;
    return a && this.locked === 0;
  }
  clearAction() { this.actionQueued = false; }
  idleMs() { return performance.now() - this.lastInput; }
  get boundScene() { return this.scene; }
}

export const Input = new InputHub();
