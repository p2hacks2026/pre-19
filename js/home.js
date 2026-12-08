// =============================================================
// home.js  ホームタブ
// キャラ・セリフ・今日のやること（達成／できなかった）・エサ
//
// キャラのリアクションの流れ:
//   1. どこかのタブでボタンが押される
//   2. Home.act(() => Rules.〇〇(...), 押したボタン) でルールを実行
//   3. 返ってきたイベント（done, levelUp など）が「順番待ち」に入る
//   4. ホームが表示されているとき、1つずつ セリフ＋動き を再生する
// 動きの中身は chara.js、セリフは下の SERIFS にある。
//
// TODO:
//   - Figma v3 ⑧ の見た目に近づける
//   - 右スワイプで達成、左スワイプでできなかった
//   - タスクが多いときは数件だけ出して「ほかN件」で折りたたむ
// =============================================================

// キャラのセリフ。性格を増やすときは、ここを性格ごとに分ける
const SERIFS = {
  greetMorning: 'おはよ！ 今日はなにで驚かせてくれるの？',
  greetDay: 'おかえり！ 今日もいっしょに がんばろ！',
  greetNight: 'ふぁ… まだ起きてたの？ 寝る前に あと1こ、どう？',
  egg: '…コツ…コツ…',
  done: { s: 'ん？ …あ、終わったんだ', m: 'えっ！ もう終わったの！？', l: 'ひっくり返る！！ ほんとに終わったの！？' },
  failed: 'えぇ… できなかったの…',
  allDone: '全部終わったの！？ びっくりしすぎて声が出ない…！',
  habitPlus: 'おっ、えらい！',
  habitMinus: 'ん？ …まぁ、そういう日もあるよ',
  fed: 'もぐもぐ… おいしい！',
  levelUp: (lv) => `Lv.${lv} になった！`,
  evolve: (stage) => `見て見て！ ${stage.name}になったよ！`,
  devolve: (stage) => `うぅ… ${stage.name}に もどっちゃった…`,
  cantFeedEgg: '（卵はまだ食べられない…）',
  noBp: 'BPがないよ… タスクを終わらせてきて！',
  eggCrack: (n) => `（卵にひびが入った… あと${CONFIG.EGG_DAYS - n}日）`,
  hatch: 'ぴゃっ！？ …うまれた！！',
  eggBroken: '（卵が割れてしまった…）',
  newEgg: '（新しい卵がころがってきた）',
  dayClear: 'きのうは全部できたね！ びっくりした！',
  lvDown: (drop, n) => `きのう ${n}こ 残ってたよ… （Lv −${drop}）`,
  died: (name) => `${name}は いなくなってしまった…`,
};

const Home = {
  message: '', // いま吹き出しに出しているセリフ
  queue: [], // 再生待ちのイベント
  playing: false,
  look: null, // 再生中に表示しているキャラ（state.chara より少し前の姿）
  root: null,

  // ---------- 外から呼ぶもの ----------

  // ルールを実行して、出てきたイベントを順番待ちに入れる
  // fn: () => Rules.setStatus(...) など / originEl: 押したボタン（BPの文字を出す場所）
  act(fn, originEl) {
    const before = JSON.parse(JSON.stringify(state.chara));
    const rect = originEl && originEl.getBoundingClientRect ? originEl.getBoundingClientRect() : null;
    const events = fn() || [];
    // BPが増えたら、押した場所に「+30 BP」とすぐ出す
    const gained = events.reduce((sum, e) => sum + (e.type !== 'fed' && e.bp ? e.bp : 0), 0);
    if (gained > 0 && rect) Chara.floatText(`+${gained} BP`, rect);
    Home.enqueue(events, before, rect);
    return events;
  },

  enqueue(events, before, rect) {
    if (!events.length) return;
    if (!Home.playing && !Home.queue.length) Home.look = before;
    for (const e of events) Home.queue.push({ ...e, rect });
    // ためすぎたら古いものから捨てる（大事なものは後ろに来る）
    if (Home.queue.length > 10) Home.queue = Home.queue.slice(-10);
    // ホームの枠ができていれば すぐ再生（まだなら、ホームを表示したときに再生）
    if (App.currentTab === 'home' && Home.root) Home.playQueue();
  },

  // ---------- 表示 ----------

  render(root) {
    if (Home.root !== root || !root.querySelector('.home-stage')) Home.build(root);
    Home.updateStatic();
    if (Home.queue.length) {
      Home.playQueue();
    } else if (!Home.playing) {
      Chara.setLook(state.chara, Chara.currentFace === 'sad' ? 'sad' : 'normal');
    }
  },

  // 最初に1回だけ、枠を作る（キャラが動いている途中で消えないように）
  build(root) {
    Home.root = root;
    root.innerHTML = `
      <div class="home-stage">
        <div class="bubble" id="home-bubble" aria-live="polite"></div>
        <button class="chara-button" id="home-chara" data-action="talk" type="button" aria-label="キャラに話しかける"></button>
        <div class="chara-name" id="home-name"></div>
        <div id="home-progress"></div>
      </div>
      <div class="card">
        <div class="card-head"><h2>今日やること</h2><span class="count" id="home-count"></span></div>
        <ul class="item-list" id="home-list"></ul>
      </div>
      <button class="main-btn" id="home-feed" data-action="feed" type="button">
        エサをあげる（${CONFIG.FEED_AMOUNT}BP）
      </button>`;
    Chara.mount(root.querySelector('#home-chara'));
    Chara.setLook(state.chara);
    root.onclick = Home.onClick;
  },

  // 変わる部分だけ書き換える
  updateStatic() {
    const root = Home.root;
    const today = Rules.today(state);
    const chara = state.chara;
    const items = Rules.itemsForDay(state, today);
    const doneCount = items.filter((i) => i.status === 'done').length;

    const bubble = root.querySelector('#home-bubble');
    const message = Home.message || Home.greeting();
    if (bubble.textContent !== message) bubble.textContent = message;

    // 再生中は、いま見えている姿の名前を出す（卵がゆれている間に「幼体」と出ないように）
    Home.updateName(Home.look || chara);

    // Lvのところ: 卵なら「うまれるまで」、孵化後は「次のLvまで」
    const progress = root.querySelector('#home-progress');
    if (chara.hatched) {
      if (!progress.querySelector('.lv-row')) {
        progress.innerHTML = `<div class="lv-row">
            <span class="lv-label"></span>
            <div class="bar"><div class="bar-fill"></div></div>
            <span class="sub lv-rest"></span>
          </div>`;
      }
      progress.querySelector('.lv-label').textContent = `Lv.${chara.lv}`;
      progress.querySelector('.bar-fill').style.width = `${(chara.exp / CONFIG.EXP_PER_LV) * 100}%`;
      progress.querySelector('.lv-rest').textContent = `あと${CONFIG.EXP_PER_LV - chara.exp}`;
    } else {
      progress.innerHTML = `<div class="egg-steps">${Array.from({ length: CONFIG.EGG_DAYS }, (_, i) =>
        `<span class="egg-step ${i < chara.eggDays ? 'is-done' : ''}">${i + 1}</span>`).join('')}
        <span class="sub">全部終わらせた日が${CONFIG.EGG_DAYS}日続くと うまれる</span>
      </div>`;
    }

    root.querySelector('#home-count').textContent = `${doneCount} / ${items.length}`;
    root.querySelector('#home-list').innerHTML = items.length
      ? items.map((i) => `
          <li class="item is-${i.status}">
            <div class="item-main">
              <div class="item-name">${UI.esc(i.name)}</div>
              <div class="item-meta">${UI.esc(i.tag)}・${i.type === 'routine' ? 'ルーティン' : (i.due < today ? `期限切れ ${UI.formatDate(i.due)}` : '今日まで')}</div>
            </div>
            <span class="item-bp">+${CONFIG.BP_BY_SIZE[i.size]}</span>
            <button class="round-btn btn-done" data-action="done" data-type="${i.type}" data-id="${i.id}" data-status="${i.status}" aria-label="達成">✓</button>
            <button class="round-btn btn-fail" data-action="failed" data-type="${i.type}" data-id="${i.id}" data-status="${i.status}" aria-label="できなかった">✕</button>
          </li>`).join('')
      : '<li class="empty">今日のやることはまだありません。タスクかルーティンを追加しよう</li>';

    root.querySelector('#home-feed').disabled = !chara.hatched;
  },

  updateName(chara) {
    const el = Home.root && Home.root.querySelector('#home-name');
    if (!el) return;
    el.innerHTML = `${UI.esc(UI.charaName(chara))}<span class="stage-tag">${Rules.stageOf(chara).name}</span>`;
  },

  onClick(ev) {
    const btn = ev.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'done' || action === 'failed') {
      // もう同じ状態なら取り消し（todoに戻す）
      const next = btn.dataset.status === action ? 'todo' : action;
      Home.act(() => Rules.setStatus(state, { type: btn.dataset.type, id: btn.dataset.id }, next), btn);
    } else if (action === 'feed') {
      Home.act(() => Rules.feed(state, CONFIG.FEED_AMOUNT), btn);
    } else if (action === 'talk') {
      if (Home.playing) return;
      Home.enqueue([{ type: 'talk' }], JSON.parse(JSON.stringify(state.chara)), null);
    }
    App.save();
    App.render();
  },

  greeting() {
    if (!state.chara.hatched) return SERIFS.egg;
    const hour = new Date().getHours();
    if (hour < 11) return SERIFS.greetMorning;
    if (hour < 20) return SERIFS.greetDay;
    return SERIFS.greetNight;
  },

  say(text) {
    Home.message = text;
    const bubble = Home.root && Home.root.querySelector('#home-bubble');
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.remove('is-pop');
    void bubble.offsetWidth; // アニメーションをもう一度動かすため
    bubble.classList.add('is-pop');
  },

  // ---------- 再生 ----------

  async playQueue() {
    if (Home.playing) return;
    Home.playing = true;
    if (Home.look) Chara.setLook(Home.look, Chara.currentFace);
    while (Home.queue.length && App.currentTab === 'home') {
      const e = Home.queue.shift();
      try {
        await Home.playEvent(e);
      } catch (err) {
        console.error(err);
      }
      await Chara.wait(350);
    }
    Home.playing = false;
    if (Home.queue.length) return; // ほかのタブに行った。戻ってきたら続きから
    Home.look = null;
    Home.updateName(state.chara);
    // 少しして、いまの本当の姿と普通の顔にもどる
    const face = Chara.currentFace;
    Chara.setLook(state.chara, face);
    setTimeout(() => {
      if (!Home.playing && !Home.queue.length) Chara.setLook(state.chara, 'normal');
    }, face === 'normal' ? 0 : 2200);
  },

  // Lvは変えるが、姿（段階）は変えない。段階が変わる分は pendingLv に取っておく
  setLvKeepStage(look, lv) {
    look.pendingLv = lv;
    const before = Rules.stageOf(look);
    const after = Rules.stageOf({ ...look, lv, maxLv: Math.max(look.maxLv || 0, lv) });
    if (after.id === before.id) {
      look.lv = lv;
    } else {
      // 段階の境目の手前で止めておく
      look.lv = lv > look.lv ? after.minLv - 1 : before.minLv;
    }
  },

  // イベント1つぶんの セリフ・顔・動き
  async playEvent(e) {
    const look = Home.look || JSON.parse(JSON.stringify(state.chara));
    Home.look = look;
    const show = (face) => {
      Chara.setLook(look, face);
      Home.updateName(look);
    };

    switch (e.type) {
      case 'done': {
        Home.say(SERIFS.done[e.size]);
        if (e.size === 's') {
          show('normal');
          await Chara.react('tilt');
          show('surprised');
          await Chara.wait(300);
        } else {
          show('surprised');
          await Chara.react(e.size === 'l' ? 'flip' : 'jump');
        }
        break;
      }
      case 'failed':
        Home.say(SERIFS.failed);
        show('sad');
        await Chara.react('droop');
        break;
      case 'allDone':
        Home.say(SERIFS.allDone);
        show('surprised');
        await Chara.react('party');
        break;
      case 'habitPlus':
        Home.say(SERIFS.habitPlus);
        show('surprised');
        await Chara.react('hop');
        break;
      case 'habitMinus':
        Home.say(SERIFS.habitMinus);
        show('normal');
        await Chara.react('tilt');
        break;
      case 'fed':
        Home.say(SERIFS.fed);
        show('normal');
        await Chara.orbs(e.rect, 5);
        await Chara.react('munch');
        break;
      case 'levelUp':
        Home.setLvKeepStage(look, e.lv); // 姿が変わるのは次の evolve で
        Home.say(SERIFS.levelUp(e.lv));
        show('surprised');
        Chara.mark(`Lv.${e.lv}`, 'lv');
        await Chara.react('spin');
        break;
      case 'evolve':
        look.lv = look.pendingLv;
        Home.say(SERIFS.evolve(e.stage));
        show('surprised');
        Chara.confetti(14);
        await Chara.react('pop');
        break;
      case 'devolve':
        look.lv = look.pendingLv;
        Home.say(SERIFS.devolve(e.stage));
        show('sad');
        await Chara.react('droop');
        break;
      case 'cantFeedEgg':
        Home.say(SERIFS.cantFeedEgg);
        show('normal');
        await Chara.react('wobble');
        break;
      case 'noBp':
        Home.say(SERIFS.noBp);
        show('sad');
        await Chara.react('shake');
        break;
      case 'eggCrack':
        look.eggDays = e.eggDays;
        Home.say(SERIFS.eggCrack(e.eggDays));
        show('normal');
        await Chara.react('wobble');
        break;
      case 'hatch':
        Home.say('……！？');
        show('normal');
        await Chara.react('wobble');
        await Chara.react('wobble');
        look.hatched = true;
        look.lv = 1;
        look.exp = 0;
        Home.say(SERIFS.hatch);
        show('surprised');
        Chara.mark('！');
        Chara.confetti(16);
        await Chara.react('pop');
        break;
      case 'dayClear':
        Home.say(SERIFS.dayClear);
        show('surprised');
        await Chara.react('jump');
        break;
      case 'lvDown':
        Home.setLvKeepStage(look, Math.max(0, look.lv - e.drop));
        Home.say(SERIFS.lvDown(e.drop, e.unfinished));
        show('sad');
        Chara.mark(`Lv −${e.drop}`, 'down');
        await Chara.react('droop');
        break;
      case 'eggBroken':
      case 'died':
        Home.say(e.type === 'died' ? SERIFS.died(e.name) : SERIFS.eggBroken);
        show('sad');
        await Chara.wait(700);
        await Chara.react('vanish');
        await Chara.wait(500);
        Object.assign(look, { kind: state.chara.kind, hatched: false, eggDays: 0, lv: 0, exp: 0 });
        show('normal');
        Home.say(SERIFS.newEgg);
        await Chara.react('rollIn');
        break;
      case 'talk':
        Home.say(Home.greeting());
        show(look.hatched ? 'surprised' : 'normal');
        await Chara.react(look.hatched ? 'hop' : 'wobble');
        break;
    }
  },
};
