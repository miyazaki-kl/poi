# poiのデータの読み方

艦これの手持ちのデータは、次のURLから最新のCSV(UTF-8、BOM付き)が取れる。相談の前に取り直すこと。

| ファイル            | 中身                                     |
| ------------------- | ---------------------------------------- |
| `/csv/ships.csv`    | 艦娘                                     |
| `/csv/equips.csv`   | 装備                                     |
| `/csv/quests.csv`   | 任務(ゲームの任務画面で読み込んだ分だけ) |
| `/csv/useitems.csv` | アイテム                                 |

URLは環境変数 `POI_SYNC_URL`、トークンは `POI_SYNC_TOKEN`。トークンは表示も保存もしないこと。`GET` だけを使うこと。

```powershell
curl.exe -sf -H "Authorization: Bearer $env:POI_SYNC_TOKEN" "$env:POI_SYNC_URL/csv/ships.csv" -o ships.csv
```

応答の `Last-Modified` が、poiが最後に送った時刻。
