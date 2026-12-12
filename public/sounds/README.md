# 効果音ファイルの置き場所

ここに音ファイル（.mp3。iPhone の Safari でも鳴るように mp3 にしている）を置き、`src/chara/sfx.ts` の `SOUND_FILES` に
「音の名前: 'ファイル名'」を書くと、その音がファイルで鳴るようになります。
ファイルがない音は、ブラウザで作る音（ピコピコ音）が鳴ります。

| 音の名前 | 鳴るとき |
|---|---|
| taskDone | タスク・ルーティン完了（ver4: task-done.mp3） |
| taskFail | できなかった（ver4: task-failed.mp3） |
| pop / jolt / big | 驚いたとき（性格で変わる） |
| sad | できなかった・好感度が下がった |
| allDone | 今日のやることが全部終わった画面（ver7: all-done.mp3） |
| party | 卒業・家出していた子が帰ってきた |
| munch | BPをあげた（もぐもぐ。作る音: かぶりつく音3回＋「おいしい♪」） |
| （playOrb） | BPの玉がキャラにとどいた（glass_002.mp3 を、玉ごとに ド・レ・ミ・ソ… と高くして鳴らす） |
| levelup | Lvが1上がるごと（ver6: level-up.mp3） |
| hatch → evolve1 | 卵から生まれた → 幼体になった（ver5: hatch.mp3 のあとに evolve-baby.mp3） |
| evolve / evolve2 / evolve3 | 成体 / 完全体 / 最終形態になった（ver5: evolve-adult / evolve-complete / evolve-final.mp3） |
| eggGet | 新しい卵が届いた（ver5: egg-get.mp3） |
| runaway | 愛想をつかして逃げられた・卵が割れた（runaway.mp3） |
| streak | その日はじめて開いたときの「〇日連続！」（ver6: new-day.mp3） |

使っている素材: Kenney「Interface Sounds」「Music Jingles」（CC0。クレジット表記なしで使える。License-*.txt）。元の .ogg を ffmpeg で mp3 に変換した。
どの音をどこで使っているかは src/chara/sfx.ts の SOUND_FILES に書いてある
https://kenney.nl/assets/interface-sounds / https://kenney.nl/assets/music-jingles

ver4 で足した音（チームが Notion「デバック・改善点ver4」に添付したもの。Pixabay の無料素材。Pixabay Content License で、クレジット表記なしで使える）:
- task-done.mp3 … soundshelfstudio「UI chime notification sound」（タスク完了）
- task-failed.mp3 … lucadialessandro「alert sound」（タスク失敗）

ver5 で足した音（チームが Notion「デバッグ・改善点ver5」に添付したもの）:
- hatch.mp3 / evolve-baby.mp3 / evolve-adult.mp3 / evolve-complete.mp3 / evolve-final.mp3 … チームが「レベルアップ候補2」をもとに作った5種類の進化の音
- egg-get.mp3 … Pixabay vadim_makes_sound「achievement badge pop sound 1」
- new-day.mp3 … Pixabay soundshelfstudio「UI chime success sound」
- runaway.mp3 … Mixkit「cartoon toy whistle」（wav を mp3 に変換）

ver6 で足した音（チームが Notion「デバック・改善点ver6」に添付したもの）:
- level-up.mp3 … 「B_agaru_dake」（Lvアップ）

ver7 で足した音（チームが Notion「デバック・改善点ver7」に添付したもの）:
- all-done.mp3 … freesound_community「success fanfare trumpets」（全部完了の画面）
