// =============================================================
// home.js  ホームタブ
// キャラ・セリフ・今日のやること（達成／できなかった）・エサ
// TODO（担当者へ）:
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
  habitMinus: 'ん？',
  fed: 'もぐもぐ… おいしい！',
  levelUp: (lv) => `Lv.${lv} になった！`,
  evolve: (stage) => `見て見て！ ${stage.name}になったよ！`,
  devolve: (stage) => `うぅ… ${stage.name}に もどっちゃった…`,
  cantFeedEgg: '（卵はまだ食べられない…）',
  noBp: 'BPがないよ… タスクを終わらせてきて！',
  eggCrack: (n) => `（卵にひびが入った… あと${CONFIG.EGG_DAYS - n}日）`,
  hatch: 'ぴゃっ！？ …うまれた！！',
  eggBroken: '（卵が割れてしまった… 新しい卵が来た）',
  dayClear: 'きのうは全部できたね！ びっくりした！',
  lvDown: (drop, n) => `きのう ${n}こ 残ってたよ… （Lv −${drop}）`,
  died: (name) => `${name}は いなくなってしまった… 新しい卵が来た`,
};

const Home = {
  message: '', // いま吹き出しに出すセリフ
  face: 'normal',

  // イベントの配列からセリフを決める（いちばん大事なものを最後に）
  showEvents(events) {
    for (const e of events) {
      switch (e.type) {
        case 'done': Home.say(SERIFS.done[e.size], 'surprised'); break;
        case 'failed': Home.say(SERIFS.failed, 'sad'); break;
        case 'allDone': Home.say(SERIFS.allDone, 'surprised'); break;
        case 'habitPlus': Home.say(SERIFS.habitPlus, 'surprised'); break;
        case 'habitMinus': Home.say(SERIFS.habitMinus, 'normal'); break;
        case 'fed': Home.say(SERIFS.fed, 'normal'); break;
        case 'levelUp': Home.say(SERIFS.levelUp(e.lv), 'surprised'); break;
        case 'evolve': Home.say(SERIFS.evolve(e.stage), 'surprised'); break;
        case 'devolve': Home.say(SERIFS.devolve(e.stage), 'sad'); break;
        case 'cantFeedEgg': Home.say(SERIFS.cantFeedEgg, 'normal'); break;
        case 'noBp': Home.say(SERIFS.noBp, 'sad'); break;
        case 'eggCrack': Home.say(SERIFS.eggCrack(e.eggDays), 'normal'); break;
        case 'hatch': Home.say(SERIFS.hatch, 'surprised'); break;
        case 'eggBroken': Home.say(SERIFS.eggBroken, 'sad'); break;
        case 'dayClear': Home.say(SERIFS.dayClear, 'surprised'); break;
        case 'lvDown': Home.say(SERIFS.lvDown(e.drop, e.unfinished), 'sad'); break;
        case 'died': Home.say(SERIFS.died(e.name), 'sad'); break;
      }
    }
  },

  say(text, face = 'normal') {
    Home.message = text;
    Home.face = face;
  },

  greeting() {
    if (!state.chara.hatched) return SERIFS.egg;
    const hour = new Date().getHours();
    if (hour < 11) return SERIFS.greetMorning;
    if (hour < 20) return SERIFS.greetDay;
    return SERIFS.greetNight;
  },

  render(root) {
    const today = Rules.today(state);
    const chara = state.chara;
    const kind = Rules.kindOf(chara);
    const stage = Rules.stageOf(chara);
    const items = Rules.itemsForDay(state, today);
    const doneCount = items.filter((i) => i.status === 'done').length;
    const message = Home.message || Home.greeting();

    // Lvのところ: 卵なら「うまれるまで」、孵化後は「次のLvまで」
    const progress = chara.hatched
      ? `<div class="lv-row">
           <span class="lv-label">Lv.${chara.lv}</span>
           <div class="bar"><div class="bar-fill" style="width:${(chara.exp / CONFIG.EXP_PER_LV) * 100}%"></div></div>
           <span class="sub">あと${CONFIG.EXP_PER_LV - chara.exp}</span>
         </div>`
      : `<div class="egg-steps">${Array.from({ length: CONFIG.EGG_DAYS }, (_, i) =>
          `<span class="egg-step ${i < chara.eggDays ? 'is-done' : ''}">${i + 1}</span>`).join('')}
          <span class="sub">全部終わらせた日が${CONFIG.EGG_DAYS}日続くと うまれる</span>
        </div>`;

    const list = items.length
      ? items.map((i) => `
          <li class="item is-${i.status}">
            <div class="item-main">
              <div class="item-name">${UI.esc(i.name)}</div>
              <div class="item-meta">${UI.esc(i.tag)}・${i.type === 'routine' ? 'ルーティン' : (i.due < today ? `期限切れ ${UI.formatDate(i.due)}` : '今日まで')}</div>
            </div>
            <span class="item-bp">+${CONFIG.BP_BY_SIZE[i.size]}</span>
            <button class="round-btn btn-done" data-action="done" data-type="${i.type}" data-id="${i.id}" aria-label="達成">✓</button>
            <button class="round-btn btn-fail" data-action="failed" data-type="${i.type}" data-id="${i.id}" aria-label="できなかった">✕</button>
          </li>`).join('')
      : '<li class="empty">今日のやることはまだありません。タスクかルーティンを追加しよう</li>';

    root.innerHTML = `
      <div class="home-stage">
        <div class="bubble">${UI.esc(message)}</div>
        <button class="chara-button" data-action="talk" type="button" aria-label="キャラに話しかける">
          ${UI.charaHtml(chara, Home.face)}
        </button>
        <div class="chara-name">${UI.esc(UI.charaName(chara))}<span class="stage-tag">${stage.name}</span></div>
        ${progress}
      </div>
      <div class="card">
        <div class="card-head"><h2>今日やること</h2><span class="count">${doneCount} / ${items.length}</span></div>
        <ul class="item-list">${list}</ul>
      </div>
      <button class="main-btn" data-action="feed" type="button" ${chara.hatched ? '' : 'disabled'}>
        エサをあげる（${CONFIG.FEED_AMOUNT}BP）
      </button>`;

    root.onclick = (ev) => {
      const btn = ev.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'done' || action === 'failed') {
        const item = { type: btn.dataset.type, id: btn.dataset.id };
        // もう同じ状態なら取り消し（todoに戻す）
        const current = items.find((i) => i.id === item.id && i.type === item.type);
        const next = current && current.status === action ? 'todo' : action;
        Home.showEvents(Rules.setStatus(state, item, next));
      } else if (action === 'feed') {
        Home.showEvents(Rules.feed(state, CONFIG.FEED_AMOUNT));
      } else if (action === 'talk') {
        Home.say(Home.greeting(), 'normal');
      }
      App.save();
      App.render();
    };
  },
};
