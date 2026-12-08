// =============================================================
// storage.js  データの保存と読み込み
// ブラウザの localStorage に、アプリのデータを丸ごと1つ保存する。
// データはその端末・そのブラウザにだけ残る。
// =============================================================

const STORAGE_KEY = 'bikkuri-todo';

const Store = {
  // 保存してあるデータを読む。なければ null
  load() {
    try {
      const text = localStorage.getItem(STORAGE_KEY);
      return text ? JSON.parse(text) : null;
    } catch (e) {
      console.warn('データを読めませんでした', e);
      return null;
    }
  },

  // データを保存する
  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('データを保存できませんでした', e);
    }
  },

  // データを全部消す
  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('データを消せませんでした', e);
    }
  },
};
