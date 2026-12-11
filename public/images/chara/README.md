# キャラの絵の置き場所

Figma「キャラデザまとめ（5キャラ・進化）」から書き出した絵（200×200、背景は透明）。
ファイル名をこのルールにすると、アプリが自動でその絵を表示します。

```
public/images/chara/<種類>/egg-<ひびの数>.png    … 卵（0 = 1日目、1 = 2日目、2 = 3日目）
public/images/chara/<種類>/<段階>-<表情>.png     … うまれたあと
```

- 種類: `mochidora`（モチドラ）/ `cookie`（クッキー）/ `mokumoku`（モクモク）/ `mochikko`（もちっこ）/ `tsunokko`（ツノッコ）
  - 増やすときは `src/game/config.ts` の `CHARA_KINDS` にも足す
- 段階: `baby`（幼体）/ `adult`（成体）/ `complete`（完全体・3段階目）/ `final`（最終形態・4段階目でいちばん豪華）
- 表情: `normal`（ふつう）/ `surprised`（びっくり）/ `sad`（がっかり）

Figmaには表情「にこにこ」「おこる」もあるが、いまのアプリでは使っていない。
