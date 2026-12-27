# SF6 Combo Lab

ストリートファイター6 のコンボ分岐（縦ブランチ）、公式フレーム表、セットアップ、起き攻め、対策ノートを扱うローカルアプリです。

## セットアップ

```bash
npm install
npm run parse:frames
npm run dev
```

`npm run dev` / `npm run build` の前に `frameData/*.md` を JSON へ変換します。

フレーム表パーサー、コンボ表記、分岐絞り込みの回帰確認は次で実行します。

```bash
npm test
```

## フレームデータの追加

1. 公式フレーム表を整理した Markdown を `frameData/{slug}.md` として置く
2. `npm run parse:frames` を実行する

キャラ一覧とフレーム数値は `frameData/*.md` だけを正とします。空欄と `-` は未記載 (`null`) です。

## 主な機能

- 条件チップによるコンボ / セットアップ / 起き攻め分岐の絞り込み
- Git ブランチ風の縦インデント表示
- キャラ切替、カテゴリ絞り込み、有利フレームによる確定反撃ハイライト
- コンボ / セットアップ / 起き攻め / 分岐 / 略称 / 対策ノートの編集と `localStorage` 保存
- 対策ノートはキャラの英語 slug ごとに `sf6_matchup_notes_v1` へ保存
