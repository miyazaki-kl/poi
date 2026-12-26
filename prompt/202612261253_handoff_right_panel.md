# 引き継ぎ書: 右側パネルの一覧を常時表示、下に艦隊

- 作成: 2026-12-26
- 前回の作業ログ: `prompt/202612261238_fleet_under_game_layout.md`

## やりたいこと

ユーザーの言葉:「一覧と艦隊がタブわかれてるのがきもいので一覧を上に出しっぱなし、艦隊を下側に出すようにしたい」

- **右側のパネル**の中で、上に一覧(overview)を常に表示し、その下に艦隊を表示する。今の一覧の下は空いている。
- ゲーム画面の下の第1艦隊(前回追加)は残す。
- 前提はフルHD(1920×1080)、ゲーム画面1200×720。
- 艦隊タブの表示内容(艦隊の切り替えなど)を変える依頼は出ていない。

## 今の状態

- 前回の作業は [PR 1](https://github.com/miyazaki-kl/poi/pull/1) として `miyazaki-kl/poi` の `master` にマージ済み。本家 `poooi/poi` には何も送らない。
- 次の作業は、`git fetch` した最新の `origin/master` から新しいブランチを切る。`feat/fleet-under-game` は使わない。
- 未コミット: この引き継ぎ書、`skills/dummy-data/`、`AGENTS.md` の1行。次のPRに含めてよいか確認する。
- コミット、push、PRは、頼まれてから行う。

## 触る場所

| ファイル | 内容 |
| --- | --- |
| `views/components/tab-area/index.tsx` | 右側のパネル全体。タブの切り替え、キー操作(`main-view` / `ship-view`) |
| `views/components/tab-area/left-panel.tsx` | 一覧・艦隊・設定のタブ |
| `views/components/main/index.tsx` | 一覧の中身。`react-grid-layout` の配置 |
| `views/components/ship/index.tsx` | 艦隊の表示。`FleetShipView` は公開済み |

既存の「タブを2分割」(`poi.tabarea.double`)は、**一覧と艦隊が同じ側のタブのまま**で、分かれるのはプラグインだけ。この依頼は解決しない。

## 注意点(前回の失敗)

- 一覧の下の空白を埋めようとして高さを自動調整したら、右側が動き続けた。高さの自動調整を入れるなら、数秒後も配置が変わらないことを確認する。
- 保存されている一覧の配置(`poi.mainpanel.layout`)は書き換えない。
- 頼まれた範囲だけ変える。元の表示をベースにする。
- 早めに画面を見せる。テストは画面のOKが出てから。
- タブをなくすと、艦隊タブを前提にしたキー操作やTouchBar、起動テストに影響する可能性がある。

## 確認方法

- ダミーデータ入りの起動: `skills/dummy-data/SKILL.md`
- `.claude/skills` のジャンクションがないので、skillは自動で読み込まれない。`skills/<name>/SKILL.md` を直接読む。関係するのは `ui-patterns`、`visual-verification`、`dummy-data`。
- 画面を見せたあと、poiは起動したままにする。
- テスト: `npm run typecheck`、`npm test`、`npm run test:smoke:dev`。Storybookのテストは、Playwrightのブラウザがないので未実行。

## ユーザーの好み

- 日本語で、短く。
