// =============================================================
// ui.js  どのタブでも使う、画面の小さな道具
// =============================================================

const UI = {
  // 文字をHTMLに入れるときは必ずこれを通す（< や > で画面が壊れないように）
  esc(text) {
    return String(text ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  WEEKDAYS: ['日', '月', '火', '水', '木', '金', '土'],

  // "2026-12-08" → "12/8（火）"
  formatDate(dateStr) {
    const d = parseDate(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()}（${UI.WEEKDAYS[d.getDay()]}）`;
  },

  // 期限まであと何日か
  daysLeft(fromStr, toStr) {
    return Math.round((parseDate(toStr) - parseDate(fromStr)) / 86400000);
  },

  // タグの選択肢 <option> を作る
  tagOptions(selected) {
    return CONFIG.TAGS.map(
      (t) => `<option value="${UI.esc(t)}" ${t === selected ? 'selected' : ''}>${UI.esc(t)}</option>`
    ).join('');
  },

  // 驚きレベルの選択肢 <option> を作る
  sizeOptions(selected = 'm') {
    return Object.keys(CONFIG.SIZE_LABEL)
      .map(
        (s) =>
          `<option value="${s}" ${s === selected ? 'selected' : ''}>${CONFIG.SIZE_LABEL[s]}（+${CONFIG.BP_BY_SIZE[s]}BP）</option>`
      )
      .join('');
  },

  // キャラの表示名。卵の間は、何が生まれるかわからないので「ふしぎな卵」
  charaName(chara) {
    if (!chara.hatched) return 'ふしぎな卵';
    return chara.name || Rules.kindOf(chara).name;
  },

  // キャラの絵。images/chara/<種類>/<段階>-<表情>.png があればその絵、なければ仮の丸
  // 表情: normal（ふつう）/ surprised（びっくり）/ sad（がっかり）
  charaHtml(chara, face = 'normal') {
    const kind = Rules.kindOf(chara);
    const stage = Rules.stageOf(chara);
    const src = `images/chara/${kind.id}/${stage.id}-${face}.png`;
    return `
      <div class="chara chara-${stage.id} face-${face} cracks-${chara.eggDays}" style="--chara-color:${kind.color}">
        <div class="chara-placeholder" aria-hidden="true">
          ${stage.id === 'egg' ? '<span class="egg-crack"></span>' : '<span class="chara-eyes"></span>'}
        </div>
        <img class="chara-img" src="${src}" alt="${UI.esc(kind.name)}（${stage.name}）" onerror="this.remove()">
      </div>`;
  },
};
