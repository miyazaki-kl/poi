# 同梱プラグイン

ここのプラグインは、poiに入れたまま配る改造版。プラグイン画面からインストールした本家版より優先され、更新はされない。

## poi-plugin-quest-info-2(任務情報2)

- 本家: https://github.com/lawvs/poi-plugin-quest-2 (作者 lawvs。package.json と README で MIT と表示。ライセンス本文のファイルは本家にない)
- もとにした版: 0.15.19(`fec60902c66ebc811baa058f596511bc506617b5`)
- 変更: `poi-plugin-quest-info-2.patch`
  - 完了済みの任務を最初は表示しない。
  - 絞り込みボタンの数字を、絞り込んだ後の件数に合わせる。
  - 設定の「エクスポート」を、クリップボードへのJSONコピーから、CSVの保存に変える(任務ごとに「完了済」「ロック中」「ロック解除」が入る)。
  - 受注中任務の詳細に出すため、報酬の文章もpoiに渡す。

作り直すには、本家を上のコミットで取り出して patch を当て、`npm ci && npm run build` の後、
`package.json`・`i18n/`・`dist/index.js` をコピーする。
