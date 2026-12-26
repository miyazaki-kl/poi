# このフォークの開発ルール

## 進め方

- やり取りは日本語で、短く。
- 画面の改修は、早めに画面を見せる。テストの追加は、画面のOKが出てから。
- 頼まれた範囲だけ変える。
- コミット、push、PRは、頼まれてから行う。
- 本家 `poooi/poi` には何も送らない(PRもissueも出さない)。

## 画面の確認

- ダミーデータで確認する(`skills/dummy-data/SKILL.md`)。
- ユーザーは 4K(3840×2160)、表示倍率 150%、最大化で見ている。画面の確認と調整はこの条件だけでよく、ほかの大きさでは確認しない。
- この条件にできない画面では、CDPの `Emulation.setDeviceMetricsOverride`(幅 2560、高さ 1392、`deviceScaleFactor` 1.5)で再現してスクショを撮る。撮れる画像は 3840×2088。上書きはCDPの接続を閉じると消えるので、同じ接続の中で撮る。
- このチェックアウトの開発版poiは、確認なしで閉じて起動し直してよい(ここではゲームにログインしない)。

## worktree(`.claude/worktrees/`)で作業するとき

- `node_modules` がないので、型チェックやテストの一部が、変更と関係なく失敗する。実行するときは `cmd /c mklink /J node_modules D:\dev\poi\node_modules` でリンクを張り、終わったら `cmd /c rmdir node_modules` で外す(`rm -rf` はリンク先まで消すおそれがある)。テストがキャッシュだけの `node_modules` を作っていたら、先に消す。
- マージ済みのブランチには続けてコミットしない。`git fetch` して `origin/master` から新しいブランチを切る。
- コミット前チェック(`.husky/pre-commit`)は1行目の指定がなく、`Exec format error` で失敗することがある。`--no-verify` で飛ばさず、`sh` 経由で実行させる。

## 経緯

- 過去の作業ログは `prompt/` にある。以前の判断が関係しそうなときは読む。

## 配布ビルド(Windows)

- `npm run build -- -c.npmRebuild=false`(macOS専用の部品のコンパイルを省く。Visual Studioがなくても通る)。
- Releaseのタグには `/` を入れる(例: `custom/12.0.1`)。`/` がないと、GitHubの自動ビルドが動く。
- Releaseを出すときは、`views/utils/custom-version.ts` の番号をタグに合わせて上げる(画面に出る版)。

## テスト

- MCPは今は使っていないので、`npm test` はMCPのテストを走らせない。MCPを使う・触るときは `npm run test:mcp`。
