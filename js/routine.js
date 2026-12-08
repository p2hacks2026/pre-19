// =============================================================
// routine.js  ルーティン＋習慣タブ
// 上で「ルーティン｜習慣」を切り替える
// ルーティン: 曜日ごとに決まってやること。登録した曜日のホームに自動で並ぶ
// 習慣: いい習慣は＋、やめたい習慣は−（−は記録だけ）
// TODO（担当者へ）:
//   - 曜日の表（今日を大きく、前後1日を半透明。左右にスライド）
//   - 各曜日の⚙ボタンから編集画面へ
//   - Figma v3 ⑧ の見た目に近づける
// =============================================================

const Routine = {
  mode: 'routine', // 'routine' | 'habit'

  render(root) {
    root.innerHTML = `
      <h1 class="page-title">ルーティン</h1>
      <div class="segment">
        <button type="button" data-mode="routine" class="${Routine.mode === 'routine' ? 'is-active' : ''}">ルーティン</button>
        <button type="button" data-mode="habit" class="${Routine.mode === 'habit' ? 'is-active' : ''}">習慣</button>
      </div>
      <div id="routine-body"></div>`;

    root.querySelector('.segment').onclick = (ev) => {
      const btn = ev.target.closest('[data-mode]');
      if (!btn) return;
      Routine.mode = btn.dataset.mode;
      App.render();
    };

    const body = root.querySelector('#routine-body');
    if (Routine.mode === 'routine') Routine.renderRoutines(body);
    else Routine.renderHabits(body);
  },

  renderRoutines(body) {
    const today = Rules.today(state);
    const todayWeekday = weekdayOf(today);
    const log = state.routineLog[today] || {};

    const rows = state.routines.length
      ? state.routines.map((r) => {
          const isToday = r.days.includes(todayWeekday);
          const status = isToday ? log[r.id] || 'todo' : 'off';
          const days = r.days.length === 7 ? '毎日' : r.days.map((d) => UI.WEEKDAYS[d]).join('・');
          return `
          <li class="item is-${status}">
            <div class="item-main">
              <div class="item-name">${UI.esc(r.name)}</div>
              <div class="item-meta">${UI.esc(r.tag)}・${days}・驚き${CONFIG.SIZE_LABEL[r.size]}</div>
            </div>
            ${isToday ? `
              <button class="round-btn btn-done" data-action="done" data-id="${r.id}" aria-label="達成">✓</button>
              <button class="round-btn btn-fail" data-action="failed" data-id="${r.id}" aria-label="できなかった">✕</button>`
              : '<span class="sub">今日はなし</span>'}
            <button class="text-btn" data-action="delete" data-id="${r.id}">削除</button>
          </li>`;
        }).join('')
      : '<li class="empty">ルーティンはまだありません</li>';

    body.innerHTML = `
      <form class="card form" id="routine-form">
        <input name="name" required maxlength="40" placeholder="決まってやること（例: ストレッチ）">
        <div class="weekday-picks">
          ${UI.WEEKDAYS.map((w, i) => `<label class="pick"><input type="checkbox" name="days" value="${i}" checked><span>${w}</span></label>`).join('')}
        </div>
        <div class="form-row">
          <label>タグ <select name="tag">${UI.tagOptions(CONFIG.TAGS[1])}</select></label>
          <label>驚き <select name="size">${UI.sizeOptions('s')}</select></label>
          <button class="main-btn small" type="submit">追加</button>
        </div>
      </form>
      <ul class="item-list card">${rows}</ul>`;

    body.querySelector('#routine-form').onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const days = f.getAll('days').map(Number);
      if (days.length === 0) {
        alert('曜日を1つ以上えらんでください');
        return;
      }
      Rules.addRoutine(state, { name: f.get('name').trim(), days, tag: f.get('tag'), size: f.get('size') });
      App.save();
      App.render();
    };

    body.querySelector('.item-list').onclick = (ev) => {
      const btn = ev.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.dataset.action === 'delete') {
        const r = state.routines.find((x) => x.id === id);
        if (!r || !confirm(`「${r.name}」を削除しますか？`)) return;
        state.routines = state.routines.filter((x) => x.id !== id);
      } else {
        const action = btn.dataset.action;
        const next = log[id] === action ? 'todo' : action;
        Home.act(() => Rules.setStatus(state, { type: 'routine', id }, next), btn);
      }
      App.save();
      App.render();
    };
  },

  renderHabits(body) {
    const today = Rules.today(state);
    const day = state.habitLog[today] || {};

    const rows = state.habits.length
      ? state.habits.map((h) => {
          const rec = day[h.id] || { plus: 0, minus: 0 };
          return `
          <li class="item">
            ${h.type === 'good' ? `<button class="round-btn btn-plus" data-action="plus" data-id="${h.id}" aria-label="＋">＋</button>` : ''}
            <div class="item-main">
              <div class="item-name">${UI.esc(h.name)}</div>
              <div class="item-meta">今日 ${h.type === 'good' ? `＋${rec.plus}` : `−${rec.minus}`}</div>
            </div>
            ${h.type === 'bad' ? `<button class="round-btn btn-minus" data-action="minus" data-id="${h.id}" aria-label="−">−</button>` : ''}
            <button class="text-btn" data-action="delete" data-id="${h.id}">削除</button>
          </li>`;
        }).join('')
      : '<li class="empty">習慣はまだありません</li>';

    body.innerHTML = `
      <p class="note">＋を押すと、ちょっと驚くよ。−は記録だけ。責めないからね。</p>
      <form class="card form" id="habit-form">
        <input name="name" required maxlength="40" placeholder="習慣（例: 水を1杯のむ／夜ふかし）">
        <div class="form-row">
          <label><input type="radio" name="type" value="good" checked> いい習慣（＋）</label>
          <label><input type="radio" name="type" value="bad"> やめたい習慣（−）</label>
          <button class="main-btn small" type="submit">追加</button>
        </div>
      </form>
      <ul class="item-list card">${rows}</ul>`;

    body.querySelector('#habit-form').onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      Rules.addHabit(state, { name: f.get('name').trim(), type: f.get('type') });
      App.save();
      App.render();
    };

    body.querySelector('.item-list').onclick = (ev) => {
      const btn = ev.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.dataset.action === 'delete') {
        const h = state.habits.find((x) => x.id === id);
        if (!h || !confirm(`「${h.name}」を削除しますか？`)) return;
        state.habits = state.habits.filter((x) => x.id !== id);
      } else {
        Home.act(() => Rules.countHabit(state, id, btn.dataset.action), btn);
      }
      App.save();
      App.render();
    };
  },
};
