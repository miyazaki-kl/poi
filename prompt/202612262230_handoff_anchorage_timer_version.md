# 引き継ぎ書: 泊地修理タイマーが始まらない、版の番号が出ない

- 作成: 2026-12-26
- 直前のリリース: https://github.com/miyazaki-kl/poi/releases/tag/custom/12.0.1-7
- 中身: [PR 11](https://github.com/miyazaki-kl/poi/pull/11)(`master` にマージ済み、`e171304f`)。本家 `poooi/poi` には何も送らない。

## 次にやること

1. **泊地修理タイマーがスタートしない**。ユーザー:「さっそくあたってる」「起動時にいきなり明石が旗艦の場合とか？」
2. **版の番号が出ない**。ユーザー:「今更気づいたけどバージョンでないねこれ」。どの `custom-N` を使っているか画面で分からない、という意味と解釈している(本人には未確認)。

## 1. タイマー

### 関係するファイル

| ファイル                                          | 内容                                        |
| ------------------------------------------------- | ------------------------------------------- |
| `views/redux/middlewares/anchorage-repair.ts`     | 開始・再開の条件                            |
| `views/redux/info/anchorage-repair.ts`            | `since`(開始時刻)を持つだけ                 |
| `views/components/ship-parts/anchorage-timer.tsx` | 表示。`since` が0か、条件外なら何も出さない |
| `views/components/ship-parts/fleet-stat.tsx`      | 第1艦隊の通常表示の「回復」の行にだけ出す   |

### 分かっていること

- 開始するのは、母港の通信(`api_port/port`)を受けたとき、第1艦隊の旗艦が条件を満たす場合。ほかに、修理艦が旗艦の艦隊の編成変更でも始まる。
- 起動直後に明石改が旗艦のケースは、実際の reducer と middleware にテスト用の母港データを流して再現し、**開始した**。起動時の旗艦が原因ではなさそう(再現用テストは消した)。
- 一覧タブの小さい艦隊表示(`MiniStatLine`)には、タイマーを入れていない。`poi.appearance.enableOverviewFleetDetail` がオフだとこの表示になる。ゲーム画面の下の艦隊には通常表示が使われる。
- 表示されない条件: 旗艦が明石(182)・明石改(187)・朝日改(958)以外、HPが半分以下、入渠中、遠征中、朝日改で艦艇修理施設(86)なし。
- 編成展開(プリセット)では開始しない(母港に戻るまで)。
- このPCのpoiのデータは22:11以降更新がなく、不具合が起きた状況は見られていない。

### ユーザーに聞くこと(未回答)

- 使っているのは custom-7 か。
- 旗艦はどれで、HPはいくつか。
- 母港に戻っても出ないか。どの画面を見ているか。

### 提案済み(未回答)

表示しないときに理由を出す(「中破で停止」「母港に戻ると開始」など)。

## 2. 版の番号

- `package.json` の版は `12.0.1` のままで、どの `custom-N` も同じ表示になる。
- 表示: `views/components/settings/about/version-info.tsx:138`(`window.POI_VERSION`)。元は `lib/env.ts:19` の `app.getVersion()`。
- `package.json` の版自体を `12.0.1-7` のように変えると、semver ではプレリリース扱いになり、プラグインの対応版の判定や更新チェックに影響するおそれがある(未確認)。表示用の番号を別に持つ方が安全そう。

## 作業環境

- worktree で作業するなら、`FORK_RULES.md` の `node_modules` のリンクの手順に従う(今は外してある)。
- 新しいブランチは、`git fetch` して `origin/master` から切る。
- コミット前チェックが `Exec format error` になる場合は、`#!/bin/sh` と `exec sh D:/dev/poi/.husky/pre-commit` だけの `pre-commit` を置いたフォルダを `core.hooksPath` に指定する。
- 起動テスト(ビルド版): `POI_PACKAGED_BIN=dist/win-unpacked/poi.exe npm run test:smoke:packaged`
- Storybookのテストは、Playwrightのブラウザがないので実行できない。

## ユーザーの好み

- 日本語で、短く。
