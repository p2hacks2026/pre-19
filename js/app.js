// =============================================================
// app.js  アプリ全体（最後に読み込む）
// データの読み込み・タブの切り替え・日付が変わったときの判定・デモボタン
// =============================================================

// アプリのデータ。どのファイルからも state で読み書きする
let state = Store.load() || Rules.createInitialState();
// 前のバージョンで作ったデータに、あとから増えた項目を足す
state.settings = state.settings || { sound: true };

const App = {
  currentTab: 'home',

  // 各タブの表示担当
  tabs: {
    home: Home,
    tasks: Tasks,
    routine: Routine,
    calendar: Calendar,
    other: Other,
  },

  init() {
    // 下のタブバー
    document.querySelector('.tabbar').onclick = (ev) => {
      const btn = ev.target.closest('[data-tab]');
      if (btn) App.showTab(btn.dataset.tab);
    };

    // デモ用: 日付を1日進める
    document.getElementById('demo-next-day').onclick = () => {
      state.dayOffset += 1;
      App.checkDate();
      App.showTab('home');
    };

    // アプリに戻ってきたとき（日付が変わっているかもしれない）
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        App.checkDate();
        App.render();
      }
    });

    App.checkDate();
    App.render();
  },

  // 日付が変わっていたら、終わった日を判定する
  checkDate() {
    const today = Rules.today(state);
    if (state.lastDate < today) {
      Home.message = '';
      Home.act(() => Rules.advanceTo(state, today));
      App.save();
    }
  },

  save() {
    Store.save(state);
  },

  showTab(name) {
    App.currentTab = name;
    for (const btn of document.querySelectorAll('.tabbar [data-tab]')) {
      btn.classList.toggle('is-active', btn.dataset.tab === name);
    }
    App.render();
  },

  // いまのタブを描き直す
  render() {
    for (const name of Object.keys(App.tabs)) {
      document.getElementById(`tab-${name}`).hidden = name !== App.currentTab;
    }
    const root = document.getElementById(`tab-${App.currentTab}`);
    App.tabs[App.currentTab].render(root);
    App.renderTopbar();
  },

  renderTopbar() {
    document.getElementById('topbar-date').textContent = UI.formatDate(Rules.today(state));
    document.getElementById('topbar-streak').textContent = `🔥 ${state.streak}日`;
    document.getElementById('topbar-bp').textContent = `${state.bp} BP`;
  },
};

App.init();
