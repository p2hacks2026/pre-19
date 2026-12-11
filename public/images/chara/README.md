# キャラの絵の置き場所

Figma「キャラデザまとめ v2（豪華な進化）」から書き出した絵（240×240、背景は透明。ver3 で差し替え）。
卵（egg-0〜2）だけは前のページ「キャラデザまとめ（5キャラ・進化）」の絵のまま。
ファイル名をこのルールにすると、アプリが自動でその絵を表示します。

```
public/images/chara/<種類>/egg-<ひびの数>.png    … 卵（0 = 1日目、1 = 2日目、2 = 3日目）
public/images/chara/<種類>/<段階>-<表情>.png     … うまれたあと
```

- 種類: `mochidora`（モチドラ）/ `cookie`（クッキー）/ `mokumoku`（モクモク）/ `mochikko`（もちっこ）/ `tsunokko`（ツノッコ）
  - 増やすときは `src/game/config.ts` の `CHARA_KINDS` にも足す
- 段階: `baby`（幼体）/ `adult`（成体）/ `complete`（完全体・3段階目）/ `final`（最終形態・4段階目）/ `ultimate`（超最終形態・Lv50・ひみつ）
- 表情: `normal`（ふつう）/ `happy`（うれしい）/ `surprised`（びっくり）/ `sad`（がっかり）
  - `ultimate` は Figma に `normal` と `surprised` しかないので、ほかの表情のときは `normal` を出す

書き出し方: Figma の「表情シート」の各マス（150×150）と「Lv50案」を、300px にそろえて1枚に並べて SVG で書き出し、
ブラウザで背景を透明にして PNG にしてから、1枚ずつ切り出して 240px に縮めた。
