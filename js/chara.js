// =============================================================
// chara.js  キャラの表示と、リアクションの動き
//
// 使い方:
//   Chara.mount(入れ物の要素)        … 最初に1回だけ。キャラの枠を作る
//   Chara.setLook(chara, 'surprised') … 見た目（種類・段階・表情）を変える
//   await Chara.react('jump')         … 動きを1つ再生する（終わるまで待てる）
//
// 動きの名前（REACTIONS に書いてある）:
//   tilt（首かしげ）/ hop（小さく跳ねる）/ jump（びっくり）/ flip（ひっくり返る）
//   party（全部達成）/ droop（しょんぼり）/ shake（いやいや）/ munch（もぐもぐ）
//   spin（Lvアップ）/ pop（ぽんっと出てくる）/ wobble（卵がゆれる）
//   vanish（消える）/ rollIn（新しい卵が転がってくる）
//
// 発表のルール: 点滅・鮮やかな赤のフラッシュ・急な画面反転は使わない。
// 端末で「視差効果を減らす」設定の人には、動きを小さくする。
// =============================================================

const Chara = {
  root: null, // キャラ全体の枠
  mover: null, // リアクションで動かす部分
  look: null, // 見た目（絵）の部分
  fx: null, // 「！」や紙吹雪を出す場所
  shownKey: '',
  currentChara: null,
  currentFace: 'normal',
  missingImages: new Set(), // 見つからなかった絵（何度も読みに行かない）
  reduced: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,

  // ---------- 表示 ----------
  mount(container) {
    container.innerHTML = `
      <div class="chara-root">
        <div class="chara-mover">
          <div class="chara-idle"><div class="chara"></div></div>
        </div>
        <div class="chara-fx" aria-hidden="true"></div>
      </div>`;
    Chara.root = container.querySelector('.chara-root');
    Chara.mover = container.querySelector('.chara-mover');
    Chara.look = container.querySelector('.chara');
    Chara.fx = container.querySelector('.chara-fx');
    Chara.shownKey = '';
  },

  // 見た目を変える。同じ見た目なら何もしない（動きが途切れないように）
  setLook(chara, face = 'normal') {
    if (!Chara.look) return;
    const kind = Rules.kindOf(chara);
    const stage = Rules.stageOf(chara);
    const cracks = Math.min(chara.eggDays || 0, CONFIG.EGG_DAYS - 1);
    const key = `${kind.id}/${stage.id}/${face}/${cracks}`;
    Chara.currentChara = chara;
    Chara.currentFace = face;
    if (key === Chara.shownKey) return;
    Chara.shownKey = key;

    const src = `images/chara/${kind.id}/${stage.id}-${face}.png`;
    Chara.look.className = `chara chara-${stage.id} face-${face} cracks-${cracks}`;
    Chara.look.style.setProperty('--chara-color', kind.color);
    Chara.look.innerHTML = `
      <div class="chara-placeholder">
        ${stage.id === 'egg'
          ? '<span class="egg-crack"></span>'
          : '<span class="chara-eyes"></span><span class="chara-mouth"></span>'}
      </div>
      ${Chara.missingImages.has(src) ? '' : `<img class="chara-img" src="${src}" alt="">`}`;
    const img = Chara.look.querySelector('img');
    if (img) {
      img.onerror = () => {
        Chara.missingImages.add(src);
        img.remove();
      };
    }
  },

  setFace(face) {
    if (Chara.currentChara) Chara.setLook(Chara.currentChara, face);
  },

  // ---------- 動きの道具 ----------
  wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  // 要素を動かして、終わるまで待つ
  move(el, keyframes, options = {}) {
    if (!el || !el.animate) return Promise.resolve();
    const duration = options.duration || 500;
    // 前の動き（消えたまま止まっているものなど）を片付けてから動かす
    for (const old of el.getAnimations ? el.getAnimations() : []) old.cancel();
    if (Chara.reduced) return Chara.wait(Math.min(duration, 300));
    const anim = el.animate(keyframes, { easing: 'ease-out', ...options, duration });
    return anim.finished.catch(() => {});
  },

  // 頭の上に文字をポンと出す（「！」「？」「Lv.5」など）
  mark(text, type = '') {
    if (!Chara.fx) return;
    const el = document.createElement('div');
    el.className = `chara-mark ${type}`;
    el.textContent = text;
    Chara.fx.appendChild(el);
    const anim = el.animate(
      [
        { transform: 'translate(-50%, 12px) scale(0.3)', opacity: 0 },
        { transform: 'translate(-50%, -8px) scale(1.15)', opacity: 1, offset: 0.2 },
        { transform: 'translate(-50%, 0) scale(1)', opacity: 1, offset: 0.35 },
        { transform: 'translate(-50%, -4px) scale(1)', opacity: 1, offset: 0.8 },
        { transform: 'translate(-50%, -16px) scale(1)', opacity: 0 },
      ],
      { duration: Chara.reduced ? 1000 : 1500, easing: 'ease-out' }
    );
    anim.finished.then(() => el.remove(), () => el.remove());
  },

  // 紙吹雪（ふわっと落ちるだけ。点滅しない）
  confetti(count = 22) {
    if (!Chara.fx || Chara.reduced) return;
    const colors = ['#5BBF95', '#FF9F5A', '#9C8CF0', '#FFD66E', '#7CC6F2'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'confetti';
      el.style.background = colors[i % colors.length];
      el.style.left = `${10 + Math.random() * 80}%`;
      Chara.fx.appendChild(el);
      const x = (Math.random() - 0.5) * 120;
      const anim = el.animate(
        [
          { transform: 'translate(0, -20px) rotate(0deg)', opacity: 0 },
          { transform: `translate(${x * 0.3}px, 0) rotate(90deg)`, opacity: 1, offset: 0.15 },
          { transform: `translate(${x}px, 170px) rotate(${360 + Math.random() * 360}deg)`, opacity: 0 },
        ],
        { duration: 1400 + Math.random() * 700, delay: Math.random() * 300, easing: 'cubic-bezier(.2,.6,.4,1)' }
      );
      anim.finished.then(() => el.remove(), () => el.remove());
    }
  },

  // 画面のどこかから、キャラに向かってBPの玉を飛ばす（エサのとき）
  async orbs(fromRect, count = 4) {
    if (!Chara.root) return;
    const layer = Chara._layer();
    const target = Chara.root.getBoundingClientRect();
    const tx = target.left + target.width / 2;
    const ty = target.top + target.height * 0.55;
    const fx = fromRect ? fromRect.left + fromRect.width / 2 : tx;
    const fy = fromRect ? fromRect.top + fromRect.height / 2 : ty + 200;
    if (Chara.reduced) return Chara.wait(300);

    const flights = [];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'orb';
      el.style.left = `${fx}px`;
      el.style.top = `${fy}px`;
      layer.appendChild(el);
      const dx = tx - fx;
      const dy = ty - fy;
      const bend = (i % 2 ? 1 : -1) * (40 + Math.random() * 40);
      const anim = el.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
          { transform: `translate(calc(-50% + ${dx * 0.4 + bend}px), calc(-50% + ${dy * 0.5}px)) scale(1)`, opacity: 1, offset: 0.45 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.5)`, opacity: 0.9 },
        ],
        { duration: 650, delay: i * 110, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }
      );
      flights.push(anim.finished.then(() => el.remove(), () => el.remove()));
    }
    await Promise.all(flights);
  },

  // 押した場所から「+30」などの文字を浮かせる
  floatText(text, rect) {
    if (!rect) return;
    const layer = Chara._layer();
    const el = document.createElement('span');
    el.className = 'float-text';
    el.textContent = text;
    el.style.left = `${rect.left + rect.width / 2}px`;
    el.style.top = `${rect.top}px`;
    layer.appendChild(el);
    const anim = el.animate(
      [
        { transform: 'translate(-50%, 0)', opacity: 0 },
        { transform: 'translate(-50%, -14px)', opacity: 1, offset: 0.2 },
        { transform: 'translate(-50%, -44px)', opacity: 0 },
      ],
      { duration: 1100, easing: 'ease-out' }
    );
    anim.finished.then(() => el.remove(), () => el.remove());
  },

  _layer() {
    let layer = document.getElementById('fx-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'fx-layer';
      document.body.appendChild(layer);
    }
    return layer;
  },

  // ---------- リアクション ----------
  async react(name) {
    const fn = REACTIONS[name];
    if (fn) await fn(Chara.mover);
  },
};

// リアクションの中身。動きを足したいときは、ここに1つ追加する
// m = 動かす部分（Chara.mover）
const REACTIONS = {
  // 首をかしげる「ん？」
  tilt: (m) => {
    Chara.mark('？', 'small');
    Sfx.play('hmm');
    return Chara.move(m, [
      { transform: 'rotate(0)' },
      { transform: 'rotate(-14deg)', offset: 0.25 },
      { transform: 'rotate(-14deg)', offset: 0.75 },
      { transform: 'rotate(0)' },
    ], { duration: 900 });
  },

  // 小さく跳ねる
  hop: (m) => {
    Sfx.play('boop');
    return Chara.move(m, [
      { transform: 'translateY(0) scale(1, 1)' },
      { transform: 'translateY(-12px) scale(0.97, 1.03)', offset: 0.4 },
      { transform: 'translateY(0) scale(1.03, 0.97)', offset: 0.8 },
      { transform: 'translateY(0) scale(1, 1)' },
    ], { duration: 450 });
  },

  // びっくり！ 縮んでから跳ねて、頭に「！」
  jump: (m) => {
    Chara.mark('！');
    Sfx.play('pop');
    return Chara.move(m, [
      { transform: 'translateY(0) scale(1, 1)' },
      { transform: 'translateY(4px) scale(1.12, 0.86)', offset: 0.15 },
      { transform: 'translateY(-36px) scale(0.92, 1.1)', offset: 0.45 },
      { transform: 'translateY(0) scale(1.08, 0.92)', offset: 0.75 },
      { transform: 'translateY(0) scale(1, 1)' },
    ], { duration: 700 });
  },

  // ひっくり返るほど驚く
  flip: async (m) => {
    Chara.mark('！！', 'big');
    Sfx.play('big');
    await Chara.move(m, [
      { transform: 'translateY(0) rotate(0)' },
      { transform: 'translateY(6px) scale(1.12, 0.86) rotate(0)', offset: 0.1 },
      { transform: 'translateY(-50px) rotate(-30deg)', offset: 0.3 },
      { transform: 'translateY(18px) rotate(-95deg)', offset: 0.5 },
      { transform: 'translateY(18px) rotate(-95deg)', offset: 0.72 },
      { transform: 'translateY(-10px) rotate(10deg)', offset: 0.88 },
      { transform: 'translateY(0) rotate(0)' },
    ], { duration: 1600, easing: 'ease-in-out' });
  },

  // 全部達成: 何回も跳ねて、紙吹雪
  party: async (m) => {
    Chara.confetti();
    Chara.mark('！！！', 'big');
    Sfx.play('party');
    await Chara.move(m, [
      { transform: 'translateY(0) rotate(0)' },
      { transform: 'translateY(-30px) rotate(-6deg)', offset: 0.18 },
      { transform: 'translateY(0) rotate(0)', offset: 0.33 },
      { transform: 'translateY(-30px) rotate(6deg)', offset: 0.5 },
      { transform: 'translateY(0) rotate(0)', offset: 0.66 },
      { transform: 'translateY(-40px) rotate(0) scale(1.06)', offset: 0.84 },
      { transform: 'translateY(0) rotate(0) scale(1)' },
    ], { duration: 1600 });
  },

  // しょんぼり（ゆっくり縮んで、もどる）
  droop: async (m) => {
    Sfx.play('sad');
    await Chara.move(m, [
      { transform: 'translateY(0) scale(1, 1)' },
      { transform: 'translateY(10px) scale(1.06, 0.88)', offset: 0.35 },
      { transform: 'translateY(10px) scale(1.06, 0.88)', offset: 0.8 },
      { transform: 'translateY(0) scale(1, 1)' },
    ], { duration: 1500, easing: 'ease-in-out' });
  },

  // いやいや（左右にゆれる）
  shake: (m) => {
    Sfx.play('wobble');
    return Chara.move(m, [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-8px)', offset: 0.2 },
      { transform: 'translateX(8px)', offset: 0.45 },
      { transform: 'translateX(-5px)', offset: 0.7 },
      { transform: 'translateX(0)' },
    ], { duration: 500 });
  },

  // もぐもぐ
  munch: (m) => {
    Sfx.play('munch');
    return Chara.move(m, [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.06, 0.92)', offset: 0.2 },
      { transform: 'scale(1, 1)', offset: 0.4 },
      { transform: 'scale(1.06, 0.92)', offset: 0.6 },
      { transform: 'scale(1, 1)', offset: 0.8 },
      { transform: 'scale(1, 1)' },
    ], { duration: 800 });
  },

  // Lvアップ: くるっと回る
  spin: (m) => {
    Sfx.play('levelup');
    return Chara.move(m, [
      { transform: 'translateY(0) rotate(0) scale(1)' },
      { transform: 'translateY(-28px) rotate(180deg) scale(1.08)', offset: 0.5 },
      { transform: 'translateY(0) rotate(360deg) scale(1)' },
    ], { duration: 900, easing: 'ease-in-out' });
  },

  // ぽんっと出てくる（孵化・進化のあと）
  pop: (m) => {
    Sfx.play('hatch');
    return Chara.move(m, [
      { transform: 'scale(0.2)', opacity: 0 },
      { transform: 'scale(1.18)', opacity: 1, offset: 0.55 },
      { transform: 'scale(0.94)', offset: 0.8 },
      { transform: 'scale(1)' },
    ], { duration: 800 });
  },

  // 卵がゆれる
  wobble: (m) => {
    Sfx.play('wobble');
    return Chara.move(m, [
      { transform: 'rotate(0)' },
      { transform: 'rotate(-10deg)', offset: 0.15 },
      { transform: 'rotate(10deg)', offset: 0.35 },
      { transform: 'rotate(-8deg)', offset: 0.55 },
      { transform: 'rotate(6deg)', offset: 0.75 },
      { transform: 'rotate(0)' },
    ], { duration: 900, easing: 'ease-in-out' });
  },

  // ふわっと消える（死んだとき・卵が割れたとき）
  vanish: (m) => {
    Sfx.play('vanish');
    return Chara.move(m, [
      { transform: 'translateY(0) scale(1)', opacity: 1 },
      { transform: 'translateY(-10px) scale(0.9)', opacity: 0.6, offset: 0.5 },
      { transform: 'translateY(-40px) scale(0.6)', opacity: 0 },
    ], { duration: 1600, easing: 'ease-in', fill: 'forwards' });
  },

  // 新しい卵が横から転がってくる
  rollIn: (m) => {
    Sfx.play('boop');
    return Chara.move(m, [
      { transform: 'translateX(-160px) rotate(-360deg)', opacity: 0 },
      { transform: 'translateX(10px) rotate(10deg)', opacity: 1, offset: 0.8 },
      { transform: 'translateX(0) rotate(0)', opacity: 1 },
    ], { duration: 1100, easing: 'ease-out' });
  },
};
