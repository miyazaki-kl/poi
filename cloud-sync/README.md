# クラウド同期

任務のカウント、受注中の任務の一覧、資源と経験値の日々の履歴、任務完了・資材・遠征のログを、複数のPCで共有する。艦・装備・任務・アイテムの一覧はCSVで置き、外から読める([読み方](CODEX.md))。

**`worker.js` が更新されたら**、Workerの「コードを編集」で貼り直してデプロイする(データは残る)。

## Cloudflareの準備(最初の1回)

画面の名前はCloudflare側の変更で少し違うことがある。

1. [dash.cloudflare.com](https://dash.cloudflare.com) でアカウントを作ってログインする。
2. D1(SQL database)で、データベースを1つ作る(名前は `poi-sync`)。
3. Workers で、Hello World のWorkerを作る(名前は `poi-sync`)。「コードを編集」で中身を全部消し、`worker.js` を貼り付けてデプロイする。
4. Workerの Settings → Bindings で D1 database を追加する。変数名は `DB`、データベースは `poi-sync`。
5. トークンを作る。PowerShellで次を実行すると、クリップボードに入る。

```powershell
$b = [byte[]]::new(32); [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); ($b | ForEach-Object { $_.ToString('x2') }) -join '' | Set-Clipboard
```

6. Workerの Settings → Variables and Secrets で、種類を Secret にして `SYNC_TOKEN` を追加し、トークンを貼る。

## poiの設定(PCごと)

設定 → 高度な設定 → クラウド同期 に、WorkerのURL(`https://poi-sync.….workers.dev`)とトークンを入れて保存する。

**いつも使っているPCを先に設定する。** あとから設定したPCは、クラウドの内容で上書きされる。

URLとトークンは `%APPDATA%\poi\cloud-sync.json` に保存する。poiのフォルダを入れ替えても消えない。

## 動き

- ゲームにログインしたときに取ってきて、変わったら数秒後に送る。
- CSVは、母港に戻るか任務画面を開いて中身が変わっていたら送る(3分に1回まで)。
- 2台で同時に動かさない。任務は、後から変わった方が残る。
- つながらないときは手元のデータで動き、あとで送る。
- スマホやブラウザで進めた分は数えられないので、カウントはその分ずれる。
