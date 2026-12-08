// =============================================================
// tasks.js  タスクタブ（1回だけのTodo）
// 追加・一覧・達成／できなかった・削除・タグで絞り込み・期限順
// TODO（担当者へ）:
//   - Figma v3 ⑧ の見た目に近づける（いちばん近い〆切を上に大きく）
//   - 編集（名前・期限・タグを変える）
//   - 日付で探す（余裕があれば）
// =============================================================

const Tasks = {
  filterTag: '', // '' ならすべて

  render(root) {
    const today = Rules.today(state);
    // 期限が近い順（期限なしは最後）
    let tasks = [...state.tasks].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    if (Tasks.filterTag) tasks = tasks.filter((t) => t.tag === Tasks.filterTag);

    const rows = tasks.length
      ? tasks.map((t) => {
          const left = t.due ? UI.daysLeft(today, t.due) : null;
          const dueText = t.due ? `〆 ${UI.formatDate(t.due)}（${left < 0 ? `${-left}日過ぎ` : left === 0 ? '今日' : `あと${left}日`}）` : '期限なし';
          return `
          <li class="item is-${t.status}">
            <div class="item-main">
              <div class="item-name">${UI.esc(t.name)}</div>
              <div class="item-meta">${UI.esc(t.tag)}・驚き${CONFIG.SIZE_LABEL[t.size]}・${dueText}</div>
            </div>
            <button class="round-btn btn-done" data-action="done" data-id="${t.id}" aria-label="達成">✓</button>
            <button class="round-btn btn-fail" data-action="failed" data-id="${t.id}" aria-label="できなかった">✕</button>
            <button class="text-btn" data-action="delete" data-id="${t.id}">削除</button>
          </li>`;
        }).join('')
      : '<li class="empty">タスクはまだありません</li>';

    root.innerHTML = `
      <h1 class="page-title">タスク</h1>
      <form class="card form" id="task-form">
        <input name="name" required maxlength="40" placeholder="やること（例: レポート提出）">
        <div class="form-row">
          <label>期限 <input type="date" name="due" value="${today}"></label>
          <label>タグ <select name="tag">${UI.tagOptions(CONFIG.TAGS[0])}</select></label>
        </div>
        <div class="form-row">
          <label>驚きレベル <select name="size">${UI.sizeOptions('m')}</select></label>
          <button class="main-btn small" type="submit">追加</button>
        </div>
      </form>
      <div class="filter-row">
        <select id="task-filter" aria-label="タグで絞り込み">
          <option value="">すべてのタグ</option>${UI.tagOptions(Tasks.filterTag)}
        </select>
      </div>
      <ul class="item-list card">${rows}</ul>`;

    root.querySelector('#task-form').onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      Rules.addTask(state, { name: f.get('name').trim(), due: f.get('due'), tag: f.get('tag'), size: f.get('size') });
      App.save();
      App.render();
    };

    root.querySelector('#task-filter').onchange = (ev) => {
      Tasks.filterTag = ev.target.value;
      App.render();
    };

    root.querySelector('.item-list').onclick = (ev) => {
      const btn = ev.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const task = state.tasks.find((t) => t.id === id);
      if (!task) return;
      if (btn.dataset.action === 'delete') {
        if (!confirm(`「${task.name}」を削除しますか？`)) return;
        state.tasks = state.tasks.filter((t) => t.id !== id);
      } else {
        const action = btn.dataset.action;
        const next = task.status === action ? 'todo' : action;
        Home.act(() => Rules.setStatus(state, { type: 'task', id }, next), btn);
      }
      App.save();
      App.render();
    };
  },
};
