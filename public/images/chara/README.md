# キャラの絵の置き場所

ファイル名をこのルールにすると、アプリが自動でその絵を表示します。
絵がないあいだは、色つきの丸（仮の絵）が出ます。

```
public/images/chara/<種類>/<段階>-<表情>.png
```

- 種類: `mochikko`（もちっこ）/ `pomu`（ぽむ）/ `tsunorin`（つのりん）
  - 増やすときは `src/game/config.ts` の `CHARA_KINDS` にも足す
- 段階: `egg`（卵）/ `baby`（幼体）/ `adult`（成体）/ `final`（最終形態）
- 表情: `normal`（ふつう）/ `surprised`（びっくり）/ `sad`（がっかり）

例: `images/chara/mochikko/baby-surprised.png`

- 背景は透明のPNG、正方形（512×512くらい）でそろえる
- 種類ごとに絵柄と大きさをそろえる（AIで作るとバラバラになりやすい）
