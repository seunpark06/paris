/**
 * 캔버스 위에 잠시 띄우는 HTML 패널 (소원 쓰기, 영상 보기)
 * 한글 입력(IME)과 영상 재생은 HTML 요소가 가장 안정적이라 DOM 을 사용합니다.
 */
import { assetUrl } from '../core/util';

function layer() {
  return document.getElementById('dom-layer') ?? document.body;
}

/** 패널이 열린 동안 게임 키 입력(스페이스·방향키 가로채기)을 멈춘다 */
function gameKeys(on: boolean) {
  const g = (window as unknown as { __game?: { input: { keyboard?: { enabled: boolean } } } }).__game;
  if (g?.input.keyboard) g.input.keyboard.enabled = on;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/**
 * 소원 쓰기. 입력한 글은 호출한 쪽에서 LocalStorage 에만 저장합니다. (외부 전송 없음)
 * @returns 적은 소원 (건너뛰면 null)
 */
export function openWishPanel(opts: { title: string; desc: string; placeholder: string; ok: string; skip: string }): Promise<string | null> {
  return new Promise((resolve) => {
    gameKeys(false);
    const el = document.createElement('div');
    el.className = 'wish-panel';
    el.innerHTML = `
      <h3>${esc(opts.title)}</h3>
      <p>${esc(opts.desc)}</p>
      <textarea maxlength="400" placeholder="${esc(opts.placeholder)}"></textarea>
      <div class="row">
        <button class="pixel-btn" data-k="skip">${esc(opts.skip)}</button>
        <button class="pixel-btn primary" data-k="ok">${esc(opts.ok)}</button>
      </div>`;
    const ta = el.querySelector('textarea')!;
    const stop = (e: Event) => e.stopPropagation();
    el.addEventListener('keydown', stop);
    el.addEventListener('keyup', stop);
    el.addEventListener('pointerdown', stop);
    const done = (v: string | null) => {
      el.remove();
      gameKeys(true);
      resolve(v);
    };
    el.querySelector('[data-k=ok]')!.addEventListener('click', () => {
      const v = ta.value.trim();
      done(v.length ? v : null);
    });
    el.querySelector('[data-k=skip]')!.addEventListener('click', () => done(null));
    layer().appendChild(el);
    setTimeout(() => ta.focus(), 50);
  });
}

/** 실제 여행 영상 재생. 파일이 없거나 재생에 실패해도 조용히 닫힌다. */
export function playVideo(src: string, title: string, caption = ''): Promise<void> {
  return new Promise((resolve) => {
    gameKeys(false);
    const el = document.createElement('div');
    el.className = 'video-panel';
    el.innerHTML = `
      <div class="caption">${esc(title)}</div>
      <video controls playsinline preload="metadata"></video>
      <div class="caption">${esc(caption)}</div>
      <button class="pixel-btn">닫기</button>`;
    const v = el.querySelector('video')!;
    const done = () => {
      v.pause();
      el.remove();
      document.removeEventListener('keydown', onKey, true);
      gameKeys(true);
      resolve();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); done(); } };
    document.addEventListener('keydown', onKey, true);
    v.addEventListener('error', () => {
      const msg = el.querySelector('.caption:last-of-type') as HTMLElement;
      msg.textContent = '영상을 불러오지 못했어요. 파일 경로(src)를 확인해 주세요.';
    });
    v.src = assetUrl(src);
    v.play().catch(() => { /* 자동재생 제한: 사용자가 재생 버튼을 누르면 된다 */ });
    el.querySelector('button')!.addEventListener('click', done);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    layer().appendChild(el);
  });
}

/** 종이 편지 보기 (숨겨진 편지 등) */
export function showLetter(title: string, body: string[]): Promise<void> {
  return new Promise((resolve) => {
    gameKeys(false);
    const el = document.createElement('div');
    el.className = 'wish-panel letter';
    el.innerHTML = `<h3>${esc(title)}</h3>${body.map((l) => `<p>${l ? esc(l) : '&nbsp;'}</p>`).join('')}<div class="row"><button class="pixel-btn primary">접어 두기</button></div>`;
    const done = () => { el.remove(); document.removeEventListener('keydown', onKey, true); gameKeys(true); resolve(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); done(); } };
    document.addEventListener('keydown', onKey, true);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.querySelector('button')!.addEventListener('click', done);
    layer().appendChild(el);
  });
}
