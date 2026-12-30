# Macでのビルド手順(このフォーク用)

Mac用の配布ファイルは出していないので、自分のMacでビルドする。**この手順はMacではまだ一度も試していない。**

対象は Apple シリコン(M1以降)の MacBook Pro。

## 用意するもの

1. コマンドラインツール。ターミナルで実行する。

   ```sh
   xcode-select --install
   ```

2. Node.js 22(22.22.2以上)。<https://nodejs.org/> のインストーラーか、Homebrewの `brew install node@22`。

## ビルド

```sh
git clone https://github.com/miyazaki-kl/poi.git
cd poi
git checkout custom/12.0.1-22
npm ci
npm run build:arm64
```

Intel Macの場合は、最後の行を `npm run build:x64` にする。

できあがるのは `dist/mac-arm64/poi.app`(Intelは `dist/mac/poi.app`)。「アプリケーション」フォルダに移して起動する。

## 最初にやる設定

設定の「表示」→「解像度」にある「特定のゲーム解像度を使用する」をオフにする。オンのままだと、ゲームの大きさがMacの画面に合わない。

画面の幅が狭いとき(1800未満)は、poiが自動で艦の行を詰めた表示に切り替える。切り替えの設定はない。

## 更新するとき

poiを終了してから実行し、できた `poi.app` で「アプリケーション」の古いものを置き換える。

```sh
git fetch --tags --force
git checkout custom/<新しい番号>
npm ci
npm run build:arm64
```

データは `~/Library/Application Support/poi` にあり、アプリを置き換えても残る。

## うまくいかないとき

- **署名のエラーでビルドが止まる**: 署名を飛ばしてビルドする。

  ```sh
  CSC_IDENTITY_AUTO_DISCOVERY=false npm run build:arm64
  ```

- **「壊れているため開けません」などと出て起動しない**: 次を実行する。

  ```sh
  xattr -cr /Applications/poi.app
  codesign --force --deep --sign - /Applications/poi.app
  ```

- **`npm ci` が失敗する**: `node -v` で版を確認する。
