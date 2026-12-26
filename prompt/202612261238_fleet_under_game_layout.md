# 作業ログ: ゲーム画面の下に第1艦隊を出すレイアウト

- 日付: 2026-12-26
- 状態: 画面はいったん現状で確定。未コミット

## 依頼の流れ

1. リポジトリの説明(主にゲームデータの取得方法)
2. 「左上に艦これ画面、下に第1艦隊、右に一覧」の配置を追加
3. 下の艦隊欄の調整
   - 燃料・弾薬バーが細く、HPバーが大きすぎる
   - 改造まであと何レベルかを出す
   - 元の艦表示をベースにして、バーの部分だけ変える
   - 装備をアイコン+装備名で縦に並べる(5行)
   - 補強増設は横にアイコンで出す(既存の見た目)
   - フルHD前提でよい
4. 艦カードの「疲労回復」を「cond」にする

## 変更内容

| ファイル | 内容 |
| --- | --- |
| `lib/default-config.ts` | 設定 `poi.layout.fleetbelow` を追加 |
| `views/components/settings/display/layout-config.tsx`, `schema.ts` | 「ゲームの位置」に選択肢を追加 |
| `views/kan-game-wrapper.tsx` | ゲームと操作バーの下に艦隊欄を配置 |
| `views/components/ship/fleet-under-game.tsx`(新規) | 下の艦隊欄。艦隊タブの表示を流用 |
| `views/components/ship/equip-names.tsx`(新規) | 装備のアイコン+名前を1行ずつ。補強増設は横にアイコン |
| `views/components/ship/ship-item.tsx` | `wideSupply` 指定時だけの表示(横バー、残りLv、装備一覧) |
| `views/components/ship/slotitems.tsx` | 補強増設だけを出す `exslotOnly` を追加 |
| `views/components/ship/index.tsx` | `FleetShipView` を公開し、`wideSupply` を渡せるようにした |
| `views/components/ship-parts/gauges.tsx` | `SupplyBar` に横向きを追加 |
| `views/components/ship-parts/styled-components.tsx` | `wideSupply` 時の列幅と行の高さ |
| `views/components/ship/ship-info-card.tsx` | 項目名を「疲労回復」から「cond」に変更 |
| `views/components/ship/ship-item.stories.tsx` | 上の項目名の確認を合わせた |
| `i18n/setting/*.json`, `i18n/main/*.json` | 選択肢名と `RemodelIn` を追加(5言語) |

`wideSupply` を指定しない右側の艦隊タブは、カードの項目名以外は変えていない。

## 現状の制限

- フルHDでゲーム画面が1200×720固定だと、下の欄は約260pxで、一度に見えるのは2隻ほど。
- 下の欄の幅が540px未満のときは、装備名を出さずアイコン表示。
- 分離ウィンドウとオーバーレイでは、下の欄は出ない。
- 画面確認はダミーデータのみ。ゲームにはログインしていない。設定画面のボタン操作は未確認。

## 詰まったところ・まずかった対応と再発防止

### 進め方

| 起きたこと | 再発防止 |
| --- | --- |
| 画面を見せずに自分で直し続け、時間がかかった | 1回直したら画面を見せて判断してもらう |
| 頼まれていない右側の余白埋めを実装した。高さが増え続け、右側のパネルが動き続けた(取り消し済み) | 依頼の範囲だけ変える。気になる点は直さず先に聞く。保存される配置(`poi.mainpanel.layout`)は自動で書き換えない |
| 下の艦表示を、勝手に2列のカードへ作り替えた(取り消し済み) | 「見づらい」は、元の表示をベースに指摘された部分だけ直す |
| 「保存値が壊れた(高さ1601)」と誤って報告し、不要な配置の初期化をした。1601はウィンドウ幅などの値だった | 値はキー名まで確認してから報告する |
| 直っていない画面を「直った」前提で話した(余白埋めは起動直後しか確認していなかった) | 確認した条件だけを報告する |

### 技術面

| 起きたこと | 再発防止 |
| --- | --- |
| `npm install` が `electron-drag-click`(macOS専用)のビルドで失敗。Visual Studioがないため | Windowsでは `npm install --ignore-scripts` の後に `npx install-electron` |
| Claude Codeのシェルは `ELECTRON_RUN_AS_NODE` を引き継ぐ | `env -u ELECTRON_RUN_AS_NODE` を付けて起動(`skills/build-and-run`) |
| perlで複数ファイルを置換し、整形後のコードと一致せず一部だけ失敗。変更前の画面を撮影した | 置換の成否を確認してから撮影する。整形後のファイルは読み直してEditで直す |
| 撮影スクリプトをシェルの置換で書き換え、引用符が崩れて構文エラー | スクリプトはWrite/Editで直す(`skills/visual-verification` にも注意あり) |
| 流用した `ShipCardZone` の `grid-column` / `grid-row` で表示が崩れた | 部品を流用するときは、その部品が持つグリッド指定を先に読む |
| 固定の行の高さに5行が入らず、5行目が切れた | 行を増やすときは `grid-template-rows` も確認する |

## テスト環境のメモ

- 撮影は `--remote-debugging-port=9222` で起動し、テスト用fixtureを `window.dispatch` で流し込んだ。
- `%APPDATA%\poi` はこの作業で作られたテスト用データ(ダミーの艦データ入り)。自分で使い始める前に消してよい。
- 初回の「ようこそ」画面は、使用統計と不具合の自動送信が最初からオン。

## テスト結果

2026-12-26、このログの作成後に実行。

| 確認 | 対象 | 結果 |
| --- | --- | --- |
| `npm run typecheck` | 全体 | OK |
| `oxlint` | 変更・追加した`.ts`/`.tsx` | 指摘なし |
| `oxfmt --check` | 同上 | OK |
| `stylelint` | 変更・追加した`.tsx` | 指摘なし |
| `npm test`(単体) | 全体 | 116ファイル / 1052件すべて成功 |
| Storybookのブラウザテスト | - | **未実行**(Playwrightのブラウザがこの環境にない) |

`ship-item.stories.tsx` の項目名の確認は変更したが、上の理由で実行して確かめていない。
