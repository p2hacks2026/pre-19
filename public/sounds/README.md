# 効果音ファイルの置き場所

ここに音ファイル（.mp3。iPhone の Safari でも鳴るように mp3 にしている）を置き、`src/chara/sfx.ts` の `SOUND_FILES` に
「音の名前: 'ファイル名'」を書くと、その音がファイルで鳴るようになります。
ファイルがない音は、ブラウザで作る音（ピコピコ音）が鳴ります。

| 音の名前 | 鳴るとき |
|---|---|
| pop / jolt / big | タスク完了（性格で変わる） |
| sad | できなかった・好感度が下がった |
| party | 全部達成 |
| munch | BPをあげた（もぐもぐ。作る音: かぶりつく音3回＋「おいしい♪」） |
| （playOrb） | BPの玉がキャラにとどいた（glass_002.mp3 を、玉ごとに ド・レ・ミ・ソ… と高くして鳴らす） |
| levelup | Lvアップ |
| evolve | 進化（いちばん豪華に） |
| hatch | 卵がかえった |
| streak | その日はじめて開いたときの「〇日連続！」（3・7・10・30・100日など きりのいい日は party） |

使っている素材: Kenney「Interface Sounds」「Music Jingles」（CC0。クレジット表記なしで使える。License-*.txt）。元の .ogg を ffmpeg で mp3 に変換した。
どの音をどこで使っているかは src/chara/sfx.ts の SOUND_FILES に書いてある
https://kenney.nl/assets/interface-sounds / https://kenney.nl/assets/music-jingles
