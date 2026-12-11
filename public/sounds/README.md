# 効果音ファイルの置き場所

ここに音ファイル（.ogg か .mp3）を置き、`src/chara/sfx.ts` の `SOUND_FILES` に
「音の名前: 'ファイル名'」を書くと、その音がファイルで鳴るようになります。
ファイルがない音は、ブラウザで作る音（ピコピコ音）が鳴ります。

| 音の名前 | 鳴るとき |
|---|---|
| pop / jolt / big | タスク完了（性格で変わる） |
| sad | できなかった・好感度が下がった |
| party | 全部達成 |
| munch | BPをあげた（もぐもぐ） |
| levelup | Lvアップ |
| evolve | 進化（いちばん豪華に） |
| hatch | 卵がかえった |
| streak | その日はじめて開いたときの「〇日連続！」 |

使う予定の素材: Kenney「Interface Sounds」「Music Jingles」（CC0。クレジット表記なしで使える）
https://kenney.nl/assets/interface-sounds / https://kenney.nl/assets/music-jingles
