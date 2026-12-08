// =============================================================
// other.js  その他タブ
// キャラのプロフィール・記録・設定・データのリセット
// TODO（担当者へ）:
//   - 性格・着せ替えを選ぶ画面
//   - 設定の文章（キャラの説明）
//   - これまで育てたキャラ（図鑑）は余裕があれば
// =============================================================

const Other = {
  render(root) {
    const chara = state.chara;
    const kind = Rules.kindOf(chara);
    const stage = Rules.stageOf(chara);

    root.innerHTML = `
      <h1 class="page-title">その他</h1>
      <div class="card profile">
        <div class="profile-chara">${UI.charaHtml(chara)}</div>
        <div>
          <div class="item-name">${UI.esc(UI.charaName(chara))}</div>
          <div class="sub">${chara.hatched ? `${UI.esc(kind.name)}・` : ''}${stage.name}${chara.hatched ? `・Lv.${chara.lv}` : ''}・性格: ${UI.esc(chara.personality)}</div>
        </div>
      </div>
      <form class="card form" id="name-form">
        <label>なまえ <input name="name" maxlength="12" value="${UI.esc(chara.name)}" placeholder="${UI.esc(kind.name)}" ${chara.hatched ? '' : 'disabled'}></label>
        <button class="main-btn small" type="submit" ${chara.hatched ? '' : 'disabled'}>変更</button>
        ${chara.hatched ? '' : '<p class="sub">うまれたら名前をつけられます</p>'}
      </form>
      <div class="card">
        <h2>記録</h2>
        <ul class="plain-list">
          <li>持っているBP: ${state.bp}</li>
          <li>これまでに達成した数: ${state.totalDone}</li>
          <li>いまの連続日数: ${state.streak}日（さいこう ${state.bestStreak}日）</li>
          <li>これまで育てたキャラ: ${state.history.length}体</li>
        </ul>
      </div>
      <div class="card">
        <h2>デモ・開発用</h2>
        <p class="sub">アプリの中の日付: ${UI.formatDate(Rules.today(state))}（${state.dayOffset}日進めている）</p>
        <button class="text-btn danger" data-action="reset" type="button">データを全部消す</button>
      </div>`;

    root.querySelector('#name-form').onsubmit = (ev) => {
      ev.preventDefault();
      state.chara.name = new FormData(ev.target).get('name').trim();
      App.save();
      App.render();
    };

    root.querySelector('[data-action="reset"]').onclick = () => {
      if (!confirm('タスク・キャラ・記録をすべて消して、最初からにします。よろしいですか？')) return;
      Store.clear();
      state = Rules.createInitialState();
      Home.message = '';
      App.save();
      App.showTab('home');
    };
  },
};
