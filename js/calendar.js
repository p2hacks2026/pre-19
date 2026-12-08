// =============================================================
// calendar.js  カレンダータブ
// 1か月の表。全部終わらせた日は色を変える。タスクの期限を出す（ルーティンは出さない）
// TODO（担当者へ）:
//   - つながった日を帯にして、連続日数がわかるようにする
//   - 日付を押したら、その日のタスクを下に出す
//   - Figma v3 ⑧ の見た目に近づける
// =============================================================

const Calendar = {
  monthOffset: 0, // 0 = 今月, -1 = 先月, 1 = 来月

  render(root) {
    const today = Rules.today(state);
    const base = parseDate(today);
    const first = new Date(base.getFullYear(), base.getMonth() + Calendar.monthOffset, 1);
    const year = first.getFullYear();
    const month = first.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // 期限ごとのタスク
    const dueMap = {};
    for (const t of state.tasks) {
      if (t.due) (dueMap[t.due] = dueMap[t.due] || []).push(t);
    }

    const cells = [];
    for (let i = 0; i < first.getDay(); i++) cells.push('<div class="cal-cell is-blank"></div>');
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = toDateStr(new Date(year, month, d));
      const rec = state.days[dateStr];
      const allDone = rec && rec.total > 0 && rec.done === rec.total;
      const missed = rec && rec.total > 0 && rec.done < rec.total;
      const dues = dueMap[dateStr] || [];
      cells.push(`
        <div class="cal-cell ${allDone ? 'is-clear' : ''} ${missed ? 'is-missed' : ''} ${dateStr === today ? 'is-today' : ''}">
          <span class="cal-day">${d}</span>
          ${dues.length ? `<span class="cal-due" title="${UI.esc(dues.map((t) => t.name).join('、'))}">〆${dues.length}</span>` : ''}
        </div>`);
    }

    const monthDues = state.tasks
      .filter((t) => t.due && t.due.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`))
      .sort((a, b) => a.due.localeCompare(b.due));

    root.innerHTML = `
      <h1 class="page-title">カレンダー</h1>
      <div class="card streak-card">
        <div><span class="big-number">${state.streak}</span> 日連続</div>
        <div class="sub">さいこう記録 ${state.bestStreak}日</div>
      </div>
      <div class="card">
        <div class="cal-head">
          <button class="text-btn" data-move="-1" aria-label="前の月">‹</button>
          <h2>${year}年 ${month + 1}月</h2>
          <button class="text-btn" data-move="1" aria-label="次の月">›</button>
        </div>
        <div class="cal-grid">
          ${UI.WEEKDAYS.map((w) => `<div class="cal-week">${w}</div>`).join('')}
          ${cells.join('')}
        </div>
        <p class="sub">色つき = 全部できた日</p>
      </div>
      <div class="card">
        <h2>この月の〆切</h2>
        <ul class="plain-list">
          ${monthDues.length ? monthDues.map((t) => `<li>${UI.formatDate(t.due)} ${UI.esc(t.name)}${t.status === 'done' ? '（済）' : ''}</li>`).join('') : '<li class="sub">なし</li>'}
        </ul>
      </div>`;

    root.querySelector('.cal-head').onclick = (ev) => {
      const btn = ev.target.closest('[data-move]');
      if (!btn) return;
      Calendar.monthOffset += Number(btn.dataset.move);
      App.render();
    };
  },
};
