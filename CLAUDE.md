@AGENTS.md

# game-trends

Twitch・YouTube Live・ツイキャス・Kick の配信ランキングサイト。将来的に他プラットフォームも統合予定。
表示名は「配信トレンド」（`lib/site.ts` の `SITE_NAME`）。リポジトリ名は
game-trends のままだが、中身は配信者・配信が主役でゲームは従なので表示名とURLを寄せた。

- 本番: https://stream-trends.sukinote.com（Cloudflare Workers）
- 旧URL: https://game-trends-psi.vercel.app（Vercel。アカウント停止中で開けない）
- リポジトリ: https://github.com/ryotakansai-cell/game-trends

### ドメイン

`sukinote.com`（好きノート）を Cloudflare Registrar で取得し、作ったサイトを
サブドメインで並べる（`stream-trends.` / `yorushika.`）。サイトごとにドメインを
買うと年額が積み上がるため1つにまとめた。名前に本名を入れないのは、一般の人に
作者の名前を見せないため。

`stream-trends.sukinote.com` は Worker の Custom Domain（`wrangler.jsonc` の
`routes`）。DNS の行は Cloudflare が自動で作るので手で書かない。同じ名前の行が
既にあるとデプロイが失敗する。

### ホスティング（Vercel → Cloudflare Workers に移した経緯）

2026-10 に Vercel Hobby がアカウントごと30日停止した（画像最適化の変換が上限
5,000回の215%）。公式ドキュメントには「超えても新しい画像の最適化が止まるだけ」と
あったが、実際は全サイト停止だった。Hobby は数える項目が多く、どれか1つを超えると
全サイトが30日止まる。サイトを増やすほどその崖に近づくので、Cloudflare Workers の
有料プラン（月$5。アカウント単位で何サイトでも同額）に移した。

- 超えても止まらず従量課金（リクエスト100万回 $0.30、CPU 100万ms $0.02）。
  上限で止める機能は無いので、予算アラートを $1 で設定してある
- 無料プランは CPU が1回10msで、Next.js のページ組み立てが収まらない（エラー1102）
- Next.js は OpenNext（`@opennextjs/cloudflare`）で変換して動かす。Vercel ほど
  そのままは動かないので、更新時は `npm run preview` で手元確認してから出す
- **Next.js を上げる前に、OpenNext がその版に対応しているかを先に確かめる**
  （`npm view @opennextjs/cloudflare@<版> peerDependencies`。`next` の範囲を見る）。
  2026-10-22 に Next.js だけ 16.4.1 に上げたら、OpenNext 1.20.8 が新しい
  `preview-props.json` を知らず、ビルドは通るのに全ページ 500 になった（preview で発見）。
  16.4.1 に対応したのは OpenNext 1.20.12 から。OpenNext は wrangler の版も求めるので一緒に上げる
- 画像最適化は使わない（`next.config.ts` の `images.unoptimized`）。Twitch の
  アイコンは配信元の 70x70 版を使う（`getUsersByLogin`）
- `*.workers.dev` の既定URLは無効（アカウントのサブドメインに本名が入るため）

## 作者について

- 業務ではC#とBlazorを使用。JavaScript/TypeScriptは学習中。
- **コードを提案するときは、何をしているかを日本語で説明すること。**
- C#との対比があると理解しやすい（例: `Map` は `Dictionary`、`.filter()` は `.Where()`）。
- 目的は「動くものを作ること」と「転職時に説明できる技術力をつけること」の両方。

## 技術構成

| 領域           | 使用技術                              |
| -------------- | ------------------------------------- |
| フレームワーク | Next.js 16 (App Router)               |
| 言語           | TypeScript                            |
| スタイル       | Tailwind CSS v4                       |
| コード整形     | Prettier（保存時に自動整形）          |
| DB             | Cloudflare D1 (SQLite)                |
| ホスティング   | Cloudflare Workers 有料（OpenNext）   |
| 定期実行       | Cloudflare Cron Triggers              |
| 外部API        | Twitch Helix API、YouTube Data API v3 |

## ディレクトリ構成

```
app/
├── page.tsx                    トップ（Live Ranking。Twitch/YouTube統合 + プラットフォーム/地域タブ）
├── trending/page.tsx           急上昇（24時間前との比較。日本/Global・配信元の絞り込み）
├── today/page.tsx              今日これまで（今日の0時から今までの最高同接の上位と、その瞬間のタイトル。毎時更新）
├── daily/page.tsx              日付ごとのまとめの一覧
├── daily/[date]/page.tsx       その日のまとめ（最高同接・前日から伸びた人・自己ベスト・見られたゲーム）。ナビは「まとめ」
├── daily/[date]/opengraph-image.tsx  その日の上位3人の OGP 画像
├── opengraph-image.tsx         サイト全体の OGP 画像（個別の画像が無いページで使われる）
├── creators/suggest/route.ts   検索欄の候補の一覧（JSON。直近14日の集計＋直近24時間の記録から上位2,000人。6時間作り置き）
├── creators/page.tsx           配信者一覧・検索（日本の配信者全体。配信中 / 7日の最高同接 / 7日の配信時間で並べ替え）
├── creators/[id]/page.tsx      クリエイター統合ページ（全プラットフォームを1ページに）
├── games/page.tsx              ゲームランキングの「総合」（上に「いま話題のゲーム」、下に各プラットフォームの上位5本。単位が違うので順位は混ぜない）
├── games/twitch/page.tsx       ゲームランキング（Twitch で見られている順。YouTube側にゲーム判定が無いため。以前は /games だった）
├── games/kick/page.tsx         ゲームランキング（Kick で見られている順。日本語の上位100配信 / 全世界の上位100配信。雑談・外配信は含まない）
├── games/steam/page.tsx        ゲームランキング（Steam で遊ばれている順。24時間前比・Twitch の視聴者数・日本の配信数）
├── games/roblox/page.tsx       ゲームランキング（Roblox で遊ばれている順）
├── games/appstore/page.tsx     ゲームランキング（App Store の日本のゲーム。セールス / 無料。24時間前からの順位の変化）
├── games/ratio/page.tsx        見られ度（Twitch の視聴者 ÷ Steam で遊んでいる人）
├── games/[id]/page.tsx         ゲーム詳細（配信者一覧 + 外部リンク）
├── streamers/[login]/page.tsx  配信者ページ（Twitch単体。配信の記録・クリップ・アーカイブ）
├── youtube/[channelId]/page.tsx YouTube チャンネルのページ（名寄せしていない人。DB の記録だけで作る）
├── twitcasting/[userId]/page.tsx ツイキャスの配信者のページ（同上。中身は components/AccountRecordPage.tsx で共通）
├── kick/[userId]/page.tsx      Kick の配信者のページ（同上）
└── api/
    ├── cron/snapshot/route.ts        Twitch: 毎時DBに保存（games/snapshots、accounts/live_snapshots）
    ├── cron/youtube-snapshot/route.ts YouTube: 毎時DBに保存（accounts/live_snapshots、監視リスト）
    ├── cron/daily/route.ts           毎日: 前日分を daily_stats にまとめ、90日より古い毎時の記録を消す
    ├── cron/bluesky/route.ts         Bluesky に投稿（?kind=daily / live。cron-worker が決まった時刻に呼ぶ）
    ├── cron/play-snapshot/route.ts   毎時: ゲームを遊んでいる人数（Steam・Roblox）を play_snapshots に記録
    ├── cron/twitcasting-snapshot/route.ts ツイキャス: 毎時DBに保存（おすすめ上位100 + 名寄せ済みの人）
    ├── cron/kick-snapshot/route.ts   Kick: 毎時DBに保存（日本語の上位100 + 全世界の上位100 + 名寄せ済みの人）
    ├── cron/health/route.ts          収集の見張り用：配信元ごとの最新の毎時の記録の時刻を返す（読むだけ。下の「収集の見張り」）
    └── cron/appstore/route.ts        App Store の順位表を受け取って保存（POST。GitHub Actions が RSS を送ってくる）
components/
├── SiteHeader.tsx              全ページ共通のヘッダー（ホーム + 下線ナビ）
├── PageHeader.tsx              各ページの見出し（紫の小さな英字 + 白い見出し + 右上に地域 + 下に絞り込み）
├── SegmentedTabs.tsx           日本/Global の切り替え（つながった2択スイッチ）
├── FilterPills.tsx             配信元の丸ボタン（すべて/Twitch/YouTube。増えても折り返す）
├── PlatformIcons.tsx           配信元の単色アイコン（色は付けず currentColor）。PlatformIcon で配信元から引ける
├── PlatformFilter.tsx          配信元の絞り込み（すべて/Twitch/YouTube/…。台帳の順に並ぶ）
├── ScrollRow.tsx               横に送る1行（右に隠れたボタンがあるあいだ右端を暗くする）
├── LiveViews.tsx               ライブランキングのカード表示とリスト表示（?view=list で切り替え）
├── GameBuzz.tsx                「いま話題のゲーム」の帯（スマホは横に送る、PC は5列）
├── CreatorSearch.tsx           配信者の検索欄（打つと候補、Enter で検索結果）
├── RelativeTime.tsx            「◯分前」（ブラウザ側で計算。作り置きされても数字が古くならない）
├── StreamStats.tsx             配信者ページの「配信の記録」（数字・日ごとの最高同接の棒グラフ・よく遊んだゲーム・比較表）
├── ShareOnX.tsx                「Xで共有」ボタン（X の投稿画面を開くだけ。API を使わない）
├── DayStreams.tsx              グラフで選んだ日の配信（タイトル・ゲーム・数字、Twitch はその日のアーカイブとクリップ）
├── HourHeatmap.tsx             よく配信する時間帯（曜日×時間。白の濃淡で、紫は使わない）
├── SameGameStreamers.tsx       同じゲームを配信している人（雑談などゲームではない分類は飛ばす）
└── SummaryTabs.tsx             ナビの「まとめ」の中の切り替え（今日 ／ 日ごとのまとめ）
lib/
├── twitch.ts                   Twitch APIとの通信（唯一の窓口）
├── youtube.ts                  YouTube Data API v3との通信 + DBからのランキング読み取り
├── twitcasting.ts              ツイキャス API v2 との通信（唯一の窓口。上限1分60回）
├── kick.ts                     Kick の公開 API との通信（唯一の窓口）
├── platforms.ts                配信元の台帳（名前・URL・サムネ・日本の判定など。API や DB を読まない）
├── platform-loaders.ts         配信元ごとの読み取りの振り分け（アイコン・統合ページの中身・ライブランキング）
├── platform-content.ts         統合ページの共通の型（PlatformContent など）。処理は書かない
├── rising.ts                   急上昇（24時間前との比較。全配信元で1つの SQL）
├── game-buzz.ts                いま話題のゲーム（配信で急増・Steam/Roblox/App Store の急上昇と初登場。24時間前と比べる。1時間作り置き）
├── creators.ts                 人物とアカウントのDB読み取り、各libへの振り分け
├── daily-stats.ts              日ごとの集計（まとめる・古い記録を消す）
├── today.ts                    今日これまでの最高同接（毎時の収集から today_peaks に反映・ページ用に読む）
├── daily.ts                    日付ごとのまとめページのデータ（日本の配信者に絞る JAPAN_FILTER もここ）
├── streamer-list.ts            配信者タブの一覧（並び替え）と検索
├── stats-extras.ts             配信者ページの追加情報（時間帯・同じゲームの人・選んだ日の配信）を3ページ共通で取る
├── stats-summary.ts            配信者ページの要約の材料（日本の配信者の中の平均同接の順位・前の30日との比較）。順位は1日1回作り置き（1回約73万行）
├── og.tsx                      OGP 画像の共通部品（日本語フォントの取得・ロゴ・枠・アイコン付きのランキング画像 rankingImage）
├── text.ts                     文字数（書記素）・切り詰め・配信タイトルを一覧向けに縮める shortTitle
├── play.ts                     ゲームの人数の記録と読み取り（Steam・Roblox 共通。play_titles / play_snapshots）
├── steam.ts                    Steam の人数の収集（鍵なしの公開 API）と、Twitch のゲームへの結び付け（IGDB 経由）
├── roblox.ts                   Roblox の人数の収集（公式に案内されていない公開の窓口）
├── appstore.ts                 App Store の日本のゲームのランキング（Apple 公式の RSS を読み解いて保存・DB から読む）
├── bluesky.ts                  Bluesky への投稿（朝8時に前日のまとめ、12・18・21時にいま見られている配信）
├── account-stats.ts            アカウントの直近30日の統計（daily_stats と、ゲームは毎時の記録から）
├── snapshot-range.ts           live_snapshots を時刻の範囲で絞る部品、日本時間の日付
├── db.ts                       DB の窓口（読み書き共通の getDbClient）、大量書き込みを500件ずつに分ける部品、IN の変数を100個以下に分ける inChunks
└── d1.mjs                      D1 を libSQL と同じ形（execute / batch / rows）で使う部品。Worker の中はバインディング、外は HTTP API
scripts/
├── db.mjs                      スクリプト用の DB の窓口（D1 の HTTP API。lib/d1.mjs を使う）
├── make-bluesky-banner.tsx     Bluesky のプロフィールの背景画像（design/bluesky-banner.png）を作る
├── db-migrate.mjs              npm run db:migrate（2026-10 以降に足した表を作る。何度実行しても安全）
├── backfill-today.mjs          today_peaks を今日の毎時の記録から埋める（表を作った直後や、反映が止まっていたとき）
├── bsky-preview.mjs            npm run bsky:preview（Bluesky に投稿する文面とカードの画像を、投稿せずに確かめる）
├── test-cron.mjs               ローカル/本番のcronエンドポイントを手軽に叩くテスト用スクリプト
├── links-probe.mjs             Twitchのloginをハンドル(@xxx)として引く（1人1ユニット）
├── links-kick.mjs              Kick の候補（Twitch の login・ツイキャスの ID と同じ名前）を集め、Kick で配信しているかで判定
├── links-twitcasting.mjs       Twitchのloginをツイキャスの ID として引き、判定つきで一覧（1人1回・1.1秒間隔）
├── name-match.mjs              名前の似ている度合い（links:review と links:twitcasting で共用）
├── suggest-links.mjs           名寄せ候補をYouTube検索で集める（1人で検索1回。1日の上限は下の「YouTubeの1日の枠」）
├── links-review.mjs            候補を根拠つきで判定して一覧（50件1ユニット）
├── links-confirm.mjs           候補を確定・却下して紐付ける
├── links-undo.mjs              確定を取り消して pending に戻す
├── links-add.mjs               URL直指定で手動紐付け（channels.list 1ユニット）
├── links-rename.mjs            creatorの表示名を直す
└── link-core.mjs               紐付け処理の共通部品（confirm / add で共用）
cron-worker/                    毎時の収集・毎日の集計のAPIを呼ぶだけの Worker（Cron Triggers。サイトとは別にデプロイ）
wrangler.jsonc                  サイト本体の Worker 設定（Custom Domain、R2・D1 バインディング）
open-next.config.ts             OpenNext の設定（fetch の作り置きを R2 に置く）
```

## 設計上の決定と、その理由

外部API通信は必ず `lib/twitch.ts` / `lib/youtube.ts` を経由する。ページから直接fetchしない。

DBは正規化してある。「マスタ」と「1時間ごとの履歴」に分離する方針は一貫していて、
名前や画像URLを毎時間保存するのは冗長なため。

DBはSupabase(PostgreSQL)からTurso(libSQL)に移行済み。無料枠の容量
（Supabase 500MB → Turso 5GB）と、複数プラットフォームのスナップショットが
増える見込みを踏まえた判断。読み取り/書き込みクライアントの分離もやめた
（ページからDBを直接読む場面が無く、RLS前提の分離が最初から不要だった）。

**2026-11-07 に Turso から Cloudflare D1 に移した。** Turso は読み取りが無料枠（月5億行）を超え（11月は1日約2,500万行）、
有料プランにしていた。D1 は Workers 有料プラン（月$5。既に払っている）の枠に収まる：

| 項目（2026-11 の公式の数字） | Workers 有料プランに込み                | 実測                                |
| ---------------------------- | --------------------------------------- | ----------------------------------- |
| 読み取り                     | 月250億行（超過 $0.001/100万行）        | 月約8億行（込みの約3%）             |
| 書き込み                     | 月5,000万行（超過 $1/100万行）          | Turso では月約1,200万行（下の注意） |
| 容量                         | 5GB（DB 1つの上限は10GB・引き上げ不可） | 約1.15GB（2027-01-01。下の注意）    |

- 込みの枠は **Workers 有料プランの更新日** にリセットされる（毎月1日ではない）
- **D1 は索引への書き込みも1行と数える**（live_snapshots は表＋索引2つで1件3行）。Turso の数字より増えるので、書き込みの実測を見ておく
- 容量は 2026-11-07 の約360MBから 2027-01-01 に約1.15GB になった。毎時の記録（`live_snapshots`。384万行）を90日分ためている途中のためで、
  異常ではない（90日より前が消えているのも確認した）。1月中旬に90日分がそろうと、毎時の記録は増えなくなる。
  その後は消さない `daily_stats` が月約39万行（1行の大きさからの計算で月約80MB）ずつ増えるので、込みの5GBに届くのは約4年後の見込み
- 使用量は Cloudflare のダッシュボード（Storage & Databases → D1 → stream-trends → Metrics）か
  `npx wrangler d1 info stream-trends`。どの SQL が何行読んだかは `npx wrangler d1 insights stream-trends --sort-by=reads`
  （Turso の Top Queries にあたる。数分遅れて出る）
- Time Travel で過去30日の任意の時点に戻せる（`npx wrangler d1 time-travel restore stream-trends --timestamp=…`）
- 場所は APAC（利用者が日本なので）

つなぎ方は `lib/db.ts` の `getDbClient()` の1か所だけ。Worker の中（ページ・cron の API）は D1 のバインディング
（`wrangler.jsonc` の `DB`）、外（ビルド時の作り置き・`next dev`・手元のスクリプト）は D1 の HTTP API（`D1_API_TOKEN`）で、
どちらも `lib/d1.mjs` が `@libsql/client` と同じ形（`execute` / `batch` / `rows` / `rowsAffected` / `lastInsertRowid`）で返す。
呼ぶ側の約90か所を書き換えずに移すためにこの形にした。D1 で気をつけること：

- **1つの SQL に渡せる変数（?）は100個まで。** `IN (?, ?, …)` に件数ぶん並べる所は `inChunks`（lib/db.ts）で分ける。
  100個を超えると `lib/d1.mjs` が送る前に止める
- 1文の長さは100KBまで、1回の SQL（batch 全体も）は30秒まで。batch は1つのトランザクション
- 名前付きの変数（`:name`）は使えない。`sqlite_version()` などの一部の関数、UNION ALL をたくさんつなぐ SQL は通らない
- **外部キー（REFERENCES）を必ず強制する**（Turso はしていなかった）。移すときに表の定義から REFERENCES を外して挙動をそろえた。
  新しい表にも REFERENCES は書かない（親の行を消すと書き込みが失敗する）
- `PRAGMA optimize` は ANALYZE を走らせるので実行しない（下の「読む順の指示」が変わるため）

移した手順：Turso の `/dump`（HTTP。CLI 不要）で SQL を取り、`BEGIN`/`COMMIT`/`PRAGMA` と旧テーブル4つ・REFERENCES を除いて
`npx wrangler d1 execute stream-trends --remote --file=…`（約320MB・送信込み約7分）。毎時48分のツイキャスの収集の後に写し直し、
行数を確かめてから Secret の `DB_BACKEND` を `d1` にして切り替えた。移す前に、本物のページと収集が流す SQL 96種類を
Turso と D1 の両方に流し、結果がすべて同じで読み取り行数もほぼ同じ（225万行）なのを確かめた。
旧テーブル（`streamers` 系・`youtube_streamers` 系）は移していない。

DBはプラットフォーム非依存の3テーブルに統合済み。`creators`（人物）/
`accounts`（各プラットフォームのアカウント。`platform` + `platform_id` が一意）/
`live_snapshots`（1時間ごとの配信記録）。`accounts.creator_id` が `creators` を
指す1対Nで、これがクロスプラットフォームの名寄せの本体。`accounts.relation` で
self（本人）/ clip（切り抜き）/ archive（アーカイブ）を区別する。
旧テーブル（`streamers` / `streamer_snapshots` / `youtube_streamers` /
`youtube_live_snapshots`）は書き込みも読み取りも停止済み。移行直後なので
まだ削除していない。`games` / `snapshots` はTwitch専用のゲームランキング用で、
これは移行しない。

**毎時の記録は90日だけ残し、それより前は日ごとの集計だけにする。**
`daily_stats`（アカウント×日本時間の日で1行：最高・平均同接、配信時間、一番遊んだゲーム）を
毎日 `cron/daily` が作り、その後で90日より古い `live_snapshots` を消す。
必ず「まとめてから消す」順で、集計が消す範囲まで済んでいなければ消さない（`lib/daily-stats.ts`）。
毎朝の集計が動かない日があった（2026-10-11。手動では正常に終わった）ので、毎時の Twitch の収集が
「昨日の分が無ければまとめる」保険も持っている（`rollupIfBehind`。あれば何もしない）。
配信者ページの統計は本人アカウントだけで出す（切り抜きの同接は本人の数字ではないため）。
名寄せ済みの人は、配信時間が一番長いアカウントで数字とグラフを出し、プラットフォームごとの比較表を添える。
グラフの棒を押すと `?day=日付` 付きの URL になり、サーバーがその日の配信をグラフの下に出す（JavaScript なし）。
90日を過ぎると毎時の記録が消えるので、`daily_stats` に「その日一番長く配信した1本」のタイトルと
YouTube の動画ID（`main_title` / `main_content_id`）を残している。全部の配信を残すと1年で数百MBになるため1本に絞った。
Twitch のアーカイブは Twitch 側で7〜60日で消えるので、リンクは残さずタイトルだけにしている。
日ごとの集計に列を足したら `npm run db:migrate` の後、`/api/cron/daily?from=日付` でその日からまとめ直せる。
配信者の統計やグラフは `daily_stats` から読む（読む行数が毎時の記録の数分の一で済む）。
間引き（古い毎時の記録を一部だけ残す）にしなかったのは、統計に必要な値は集計に全部あり、
残しても使い道が無いため。

**分析の対象は名寄せと切り離す。** 名寄せは同じ人の複数アカウントを1ページにまとめる役で、
同接・配信時間などの統計はアカウント単位で全員分を出す。そのため収集は広く取っている：

- Twitch：全世界の上位800配信 ＋ 日本語の配信は10人以上を全部（`getJapaneseStreams`。
  日本時間22時台で約1,600配信・API約20回。Twitch API の上限は1分800回で余裕がある）
  ＋ それでも漏れた名寄せ済みの人を `streams?user_id=` で直接
- YouTube：キーワード検索（新しい配信者を見つける入口）＋ 監視リスト（`youtube_watch`）の
  RSS。日本向けの検索で2日以上見つかり、30日以内に配信したチャンネルと、
  名寄せ済みの本人チャンネルが対象（2026-10 時点で約1,200）。新人も自動で入る
- ツイキャス：「おすすめ」の上位100件（日本語）＋ 名寄せ済みの人を `current_live` で直接（毎時48分）。
  2026-10-11 にカテゴリ72個を全部読んで比べたところ、同接30人以上の49件はすべておすすめに入っていた
  （10人以上だと112件中79件）。API の上限が1分60回と小さいので、カテゴリを毎時全部読むことはしていない。
  アイコンは表示のたびに API を呼ぶと上限に響くので、収集のついでに `accounts.icon_url` に残している
  （アイコンを DB に持つのはツイキャスだけ）。サムネイルは鍵なしの URL（`/users/<id>/live/thumbnail`）。
  ツイキャスの「カテゴリ」は配信者が選ぶ大まかな分類（約7割が「一般ゲーム」）で、どのゲームかが分からないので、
  ゲームのランキングには入れていない。
  **ツイキャスのユーザーID（`platform_id`）は数字だけとは限らない。** X・Google・Instagram・Facebook で登録した人は
  `c:名前` / `g:数字` / `i:数字` / `f:数字` の形（2026-11-11 時点で3,126人中839人）。数字だけと決めつけたチェックで
  この人たちのページが全部404になっていた。URL では `:` が `%3A` で届くことがあるので、ページは `decodeURIComponent` してから使う
- Kick：日本語の上位100件（視聴者順なので同接10人以上は全部入る。2026-10-11 の実測で10人以上58件・最高1.1万人）
  ＋ 全世界の上位100件 ＋ 名寄せ済みの人を `channels` で直接（毎時13分）。**除外・フィルターはかけない**（オーナーの決定。
  除外の理由づけが難しく、そのままのランキングの方が価値があるため）。Kick には日本語の表示名が無く、名前は英数字のユーザー名。
  カテゴリ名を Twitch のゲームに名前で結び付けて `game_id` に入れる（`getGamesByNames`。括弧の補足を外しても探す。
  2026-10-11 の実測で視聴者の92%が結べた）。日本の Kick は視聴者の約9割が Just Chatting と IRL（ゲームではない）。
  サムネイルの URL の一部（配信ごとのID）を `content_id` に残し、急上昇などであとから同じサムネイルを出す。
  ゲームの詳細ページは Twitch と Kick の配信を混ぜて並べる（Kick の一覧は5分作り置きの1回分を使い回す）。
  名寄せは、Twitch の上位とは別の人たちが多い（同じ名前の Kick を持つ名寄せ済みの38人は、Kick で配信していなかった）

毎時の書き込みは2,000行を超えるので、名前などが前回と同じならアカウントを上書きしない
（UPSERT の末尾の `WHERE ... IS NOT excluded...`）。D1 の書き込みは月5,000万行まで込み（索引の分も数える）。

**読み取りは「読んだ行数」で数える（D1 も Turso と同じ）。** Turso のころ（無料枠 月5億行）、2026-10-14 に半月で75%を使った。原因は、
SQLite が表の統計（`ANALYZE`）を持たず、意図と違う順で読んでいたこと（急上昇1回で15万行など）。
`ANALYZE` は全部の SQL の読み方が一度に変わり、事前に確かめられないのでしていない。代わりに SQL で指示する：

- `live_snapshots` と `accounts` の結合は `CROSS JOIN`（SQLite では「左の表から読め」）。普通の JOIN だと
  「その配信元のアカウント（Twitch は2万人以上）を1人ずつ見に行く」順を選ぶ
- 索引を選び間違えるときは `INDEXED BY 索引名`（この索引で読め）、索引を使わせたくない列は `+列名`
- `MIN(x), MAX(x)` を1つの SELECT に並べると全行を読む。`(SELECT MIN…), (SELECT MAX…)` に分ける
- 索引を足したら、同じ表のほかの SQL が新しい索引に乗り換えて悪化していないかも測る
  （`youtube_video_checks` で実際に 1,000行 → 2万行になった）

D1 に移しても、この指示はそのまま効く（移す前に96種類の SQL で読み取り行数と結果が同じなのを確かめた）。

1回の SQL が何行読んだかは、D1 の結果の `meta.rows_read`（`lib/d1.mjs` は `execute` の返り値の `meta` に入れている）か、
`npx wrangler d1 execute stream-trends --remote --json --command "…"` で分かる。結果が変わらないかと合わせて、直す前後で必ず測る。

Turso（ヨルシカは引き続き使っている。同じ組織）：請求期間は毎月1日から。無料プランは1つでも上限に当たると
**組織全体（ヨルシカも）が止まる**ので、2026-10-15 に Developer プランにしていた。配信トレンドを D1 に移したので無料に戻す。
月の途中で無料に戻すとその月の読み取りはそのまま数えられるので、5億行に近い月に戻すと止まる。
配信トレンドの Turso の DB は、戻し用にしばらく残している（読み書きはゼロ）。
2026-11-13 に、コードから Turso への切り替え（`DB_BACKEND`）・移行の確認用の `DB_LOG_FILE`・`@libsql/client` を外した。
Turso に戻すときは、このコミットの前に戻す。
（Turso の CLI は Windows では WSL が必要なので入れていない）

毎時の記録から作る結果は、`unstable_cache` の鍵に「その配信元の収集の回」（`captureHour`。台帳の
`snapshotMinute` = 収集の分）を入れて、1時間に1回だけ読む。日ごとの集計から作る結果は「集計がある最新の日」を鍵に入れる。

**作り置き（`unstable_cache`）はデプロイのたびに全部消える。** OpenNext が R2 に置く作り置きの名前に
ビルドの番号が入っているため（`prefix/buildId/hash`）。push するたびに、ボットの巡回で重い集計が作り直される
（2026-10-16 の Turso の Top Queries で、日付ページのまとめが11時間に16回・約270万行）。対策は2つ：

- 文書だけの変更ではビルドしない。Cloudflare の Worker `stream-trends` → Settings → Build →
  **Build watch paths** を Include `*` / Exclude `*.md` にしてある（`.md` しか変わらない push はビルドしない）
- 内容がもう変わらない結果は DB に保存する。日付ページのまとめは、2日前より前の日を `daily_summaries`
  （JSON で1日1行）に保存し、ページは1行読むだけ（約32万行 → 1行）。保存は毎朝の `cron/daily` が
  まだ無い日を新しい順に10日ずつやる（ページからは書かない）。まとめの形を変えたら `lib/daily.ts` の
  `SUMMARY_VERSION` を上げる（古い形の行は読まずに作り直される）。`?from=` でまとめ直すと、その日以降の保存も消える

`npx wrangler d1 insights stream-trends --sort-by=reads`（`--sort-by=writes` / `time`、`--timePeriod=1d` など）で、
本番でどの SQL が何回・何行読んだかを見られる（Turso のころの Top Queries にあたる）。読み取りが増えたら、まずここを見る。

**配信元ごとの違いは「台帳」に集め、ページに `platform === "twitch" ? … : …` を書かない。**
以前はトップ・急上昇・日付のまとめ・配信者一覧など19ファイルに分かれ道が散らばっていて、
配信元を1つ足すたびに10か所以上を直す必要があった（2026-10-11 に整理）。

- `lib/platforms.ts`：名前・サイト内のページのURL・配信のURL・サムネイル・「日本の配信」の SQL・
  急上昇の設定など、API や DB を読まない情報。`PLATFORMS[platform].label` のように引く
- `lib/platform-loaders.ts`：アイコン・統合ページの中身・ライブランキングを、配信元ごとの lib に振り分ける
- `components/PlatformIcons.tsx` の `PlatformIcon`、`components/PlatformFilter.tsx`（すべて/Twitch/YouTube/… のボタン）
- 急上昇は `lib/rising.ts` の1つの SQL を配信元ごとに呼ぶ（設定の違いは台帳の `rising`）

どれも `Record<PlatformId, …>` なので、`PLATFORM_IDS` に配信元を足すと、書き忘れた所が型チェックで止まる。
配信元を足す手順：`PLATFORM_IDS` に足す → 型チェックで止まった所（台帳・LOADERS・アイコン）を埋める →
`lib/<配信元>.ts` に収集と読み取りを書く → cron を足す。ページは触らない。
統合ページの中身は `lib/platform-content.ts` の `PlatformContent` という共通の形で返す。
Twitch だけの機能（その日のアーカイブとクリップ）のように、配信元に固有のものは分かれ道のままでよい。

YouTubeは Twitch と仕組みが違う。「今ライブ中の一覧」を取る `search.list` は
キーワード（`q`）が実質必須で、地域・カテゴリだけでは0件になる。検索できるのは
1日100回までなため（太平洋時間0時＝日本時間で夏は16時・冬は17時にリセット）、日本語2キーワード＋全世界1
キーワードを時刻でローテーションする方式にしている（`lib/youtube.ts` の
`JP_LIVE_KEYWORDS` / `GLOBAL_LIVE_KEYWORDS` / `pickKeyword`）。`videos.list` は
一度に指定できる動画IDが50件までなので分割して呼ぶ。

キーワード検索だけでは同じ配信者を毎時拾えない（2026-10 の実測で、YouTube 本人アカウントを
持つ名寄せ済み93人のうち記録があったのは5人）。そこで監視リストのチャンネルは
RSS（チャンネルごとの最新15本の動画一覧。公開ファイルなので枠を使わない）から直近7日の
動画IDを集め、`videos.list` で配信中か確かめている（`getRecentVideoIdsFromFeeds` / `checkVideos`）。
7日にしているのは、予約枠を前もって作る配信者がいて、配信中でも公開日時が最大5日前だったため。
一度確かめて「普通の動画・配信終了」だった動画は `youtube_video_checks` に覚え、二度と確かめない
（配信のたびに新しい動画IDが振られるので、新しい配信は必ず「初めて見るID」になる）。
覚えないと毎時8,000本以上を確かめることになり、それだけで1日の枠を超える。
RSS は Cloudflare の同時接続の上限（6本）に合わせて6本の列で読む。2026-10 に Cloudflare 上で
783チャンネルを2回続けて読み、全件成功・約30秒だった。ただし YouTube の RSS は不安定な時期があり、2026-10-11 には Cloudflare からも自宅からも
大半が 404 / 500 だった（読み直しても戻りは小さく、他の開発者からも同じ報告がある）。
そのため「配信予定・配信中」と分かった動画は、RSS に載っていなくても毎時確かめる。

**RSS の読み取りには時間（8分）と通信回数（8,000回）の上限がある**（`lib/youtube.ts` の `FEED_*`）。
2026-12 に監視リストが約6,000件に増え、毎日数時間ずつ YouTube の記録が欠けた（見張りのメールで気づいた）。
cron-worker のログでは、15分の制限による打ち切り（`exceededWallTime`）と `Too many subrequests` だった。
保存は全部読み終えた後なので、打ち切られた回は1件も残らない。そこで2026-12-25 に、上限に達したら
読めた分だけで保存する形に直した。あわせて「6件そろうまで待つ」のをやめた（1件の読み直しの1秒を6件全部が待っていた）。
読み残しに備えて、名寄せ済みの本人を先頭にし、残りは始める位置を1時間ごとに3分の1ずつずらす。
サイト側（`stream-trends`）のログに「YouTube RSS: ◯件中 失敗… 未読… 通信…回 …秒」が毎時残る。
**未読が0でない回が続くなら、監視リスト（`youtube_watch`）のうち毎時読む人を減らすことを考える。**
止まる時間が日本時間の昼〜夕方に集中していた理由は分かっていない（当時は失敗の件数をログに残していなかった）。

返り値の `feed_failed_by_status` が 429 / 403 なら弾かれている、404 / 500 なら YouTube 側の不調。
cron は `?dryRun=1` を付けると保存せずに件数だけ返す（`npm run test:cron -- "snapshot?dryRun=1"`）。

YouTubeの1日の枠。**2026-06-01 から検索（`search.list`）は別枠になった**（公式の Quota Calculator と
Revision History で2026-12-25 に確認。以前は検索1回＝100ユニットで、全部で10,000ユニットの共有だった）。
cronはサイトの本体機能なので最優先で確保する。

```
検索      1日100回         cron が 72回（毎時3回）        → 名寄せなどに使えるのは 28回
それ以外  1日10,000ユニット cron が 約1,800（videos.list。DB の件数からの計算で、実測ではない）
```

videos.list の回数は、監視リストの人数と「配信予定・配信中」の動画の数で増える。

名寄せの検索（`suggest-links`）は1日28人を超えないこと。超えるとcronの検索が失敗し、
ランキングのデータが欠ける。作業は日をまたいで分割する。
ヨルシカのサイトとは 2026-10-11 に Google Cloud のプロジェクトごと分けた（枠はプロジェクト単位。
同じプロジェクトでキーを2本作っても枠は共有のまま）。片方の使いすぎでもう片方が止まらないようにするため。

定期実行は Cloudflare の Cron Triggers（`cron-worker/`）から収集APIを叩く。
以前は GitHub Actions の schedule だったが、混雑時に実行が飛ばされ、毎時の
はずが実際は4〜6時間おきだった（2026-10 に実行履歴とDBで確認）。Cron Triggers は
時刻どおりに動く。`cron-worker` は転送(3xx)を失敗として扱う（転送を追わずに
「成功したのに保存されない」状態になるのを防ぐ）。GitHub Actions の2つの
ワークフローは手動実行用にだけ残してある。

トップ・急上昇・各詳細ページは `searchParams` / `params` を読むため `ƒ`（表示のたびに
組み立てる）。外部APIの返事は fetch の `next.revalidate` で R2 に作り置きされる。
`/games` は `○`（ビルド時に作り、5分ごとに作り直す）。
作り直しは OpenNext のキュー（`open-next.config.ts` の `memoryQueue`）が行う。指定しないと何もしないキューになり、
○ のページがデプロイした時の中身のまま止まる（2026-10-11 まで実際に止まっていた）。`/creators` は検索と並び替えで `ƒ` になったので、
一覧の結果を `unstable_cache` で5分作り置きしている（7日分の集計を毎回読まないため）。`/sitemap.xml` も `○` だが1日1回
（配信者の上位を日ごとの集計14日分から選ぶので、1時間ごとだと読み取り枠を使いすぎる）。
この3つは**ビルド時に Twitch API と DB を読む**ので、Workers Builds の
「Build variables」に `TWITCH_CLIENT_*` と `D1_API_TOKEN` を入れてある（無いとビルドが失敗する）。
**Build variables は本番の Secret（Runtime variables）とは別の欄。** 本番の Secret に入れてもビルドには渡らない。
2026-11-07 に D1 へ移したときは Build variables が `TURSO_*` のままで、ビルドの作り置きだけ Turso を読み続けていた。
Turso の道を外した 2026-11-14 のビルドが「D1_API_TOKEN が未設定です」で失敗して気づき、`D1_API_TOKEN` を足した（`TURSO_*` は消した）。
ビルドは Worker の外なので D1 のバインディングが使えず、HTTP API で読む。そのため `D1_API_TOKEN` が要る。
Twitch のトークン取得を作り置き（force-cache）にしたことで `ƒ` から `○` に変わった
（以前は no-store だったので、トークンを使うページが全部 `ƒ` になっていた）。

`page.tsx` から自分のAPIルートをfetchしない。Server Componentなので
`lib/` の関数を直接呼ぶ。トップページはTwitch（API直叩き）とYouTube
（DB読み取り）の両方を呼び、`UnifiedEntry` という共通の形に変換して
から視聴者数でソートする（`app/page.tsx`）。YouTube側だけ例外的に
DBを直接読む（Twitchと違い、表示のたびにAPIを叩けないため）。

配信者アイコンは表示時にその場で取得し、DBには保存しない
（Twitchの`getUsersByLogin`、YouTubeの`getChannelIcons`とも同じ方針）。

配信者のリンク先はすべてサイト内にする（名寄せ済み→`/creators/[id]`、それ以外→Twitch は
`/streamers/[login]`、YouTube は `/youtube/[channelId]`）。YouTube チャンネルのページは
**YouTube API をアイコンの1回（1日作り置き）しか使わず、DB の記録だけで作る**。sitemap に載せて
検索エンジンに巡回されるので、表示のたびに API を呼ぶと1日の枠を使い切るため。
記録に無いチャンネルIDは404にし、名寄せ済みのチャンネルは統合ページへ転送する。

OGP 画像（SNS に URL を貼ったときのカード）は `next/og` で作る。日本語フォントが入っていないので、
Google Fonts から**画像に使う文字だけを切り出したフォント**（ttf・10KB前後）を取ってくる（`lib/og.tsx`）。
ブラウザらしい User-Agent を付けないと ttf が返る性質を使っている。`npm run preview`（workerd）でも動くことを確認済み。
日付ページの画像（`getDailyHeadline`、上位3人と人数）は、まとめ（`getDailySummary`）から取り出す。
以前は画像用に別の SQL を流していた（1回約6万行）が、まとめと同じ SQL だったため。終わった日は `daily_summaries` の1行を読むだけ。
日付ページの各行には、最高同接だった瞬間の配信タイトル（`peakTitle`）を出す。毎時の記録から、その日一番視聴者が多かった回のタイトルを取る
（90日より前の日は `daily_stats.main_title` で代わりにする）。数字だけでなく「何の配信が見られたか」を見せるため。
日付ページは「日本の配信者」に絞る（Twitch は日本語、YouTube は監視リスト、名寄せ済み）。
今日これまで（`/today`）と日付ごとのまとめ（`/daily`）は、ナビの「まとめ」にまとめ、ページの上の切り替え
（`SummaryTabs`：今日 ／ 日ごとのまとめ）で行き来する（2026-10-17。ナビは ライブ／急上昇／まとめ／ゲーム／配信者 の5つ）。
ライブは「いま」、急上昇は「急上昇」だけを出し、ほかのページへの入口を混ぜない。経緯：
ライブのページの見出しに「昨日のまとめ：1位 ◯◯」や「今日これまでのランキング」のリンクを置いたり、
急上昇のページに「急上昇 ／ 今日 ／ 日ごとのまとめ」の切り替えを置いたりしたが、説明とリンクが混ざってゴチャつき、
急上昇が「いろいろ入った箱」に見えたため。入口に1位の名前は出さない（オーナーの決定：1位が誰でも入口で大きく宣伝しない。
ランキング・急上昇・投稿からは誰も除外しない）。
「長時間配信」の欄は外した（上位がニュース・猫カメラ・BGM などの24時間配信ばかりだった。2026-10-16 の実測）。

**今日これまで（`/today`）は、ページのたびに今日の毎時の記録を読み直さない。** 毎時の収集が配信を記録するときに、
`today_peaks`（日付×アカウントで1行：今日の最高同接・その瞬間のタイトル・時刻）へ反映させておき、ページは上位を読むだけ。
前より同接が多いときだけ書き換える（UPSERT の末尾の `WHERE excluded.peak_viewers > …`）。1配信あたり読み取り2行、
書き込みは初回3行・伸びたとき2行・それ以外0行（2026-10-16 に実測）。ページは約560行（日本以外の大きな配信を飛ばす分を含む）。
毎回作り直す形だと1か月最大7,000万行、この形で約400万行。Twitch は日本語の配信と名寄せ済みの人だけを入れる
（全世界の上位800まで入れると書き込みが約4割増えるため）。2日より前の行は毎朝の集計で消す。
全世界の上位800配信も記録しているので、絞らないと英語圏の大物で埋まるため。

ゲームを「遊んでいる人数」は、配信と同じく「マスタ（`play_titles`）＋毎時の記録（`play_snapshots`）」で持つ
（Steam 上位100本・Roblox 上位約100本。毎時8分に `cron/play-snapshot`。90日で消す）。
90日より前の推移は、毎朝の集計で作る `play_daily`（ゲーム×日：最高・平均の人数、一番良かった順位）から読む。
Steam の画像は毎日マスタを更新するときに取り直す。ストアに画像が無いゲームは Twitch のパッケージ画像で代わりにする。
名前・画像・Twitch との対応はマスタに1日1回だけ更新し、ページは DB から読む。
Steam の画像は昔の決まったURL（capsule_184x69.jpg）だと新しいゲームが404になるので、ストアの API が返すURLを使う。
「日本で◯人が配信中」は Twitch API でゲームごとに数える（DB の毎時の記録は10人以上の配信だけで、ゲームのページより少なく出ていた）。
Steam のランキング（`lib/steam.ts`）は鍵なしの公開 API。Steam のゲームを Twitch のゲームに結び付けるのは
Steam のID → IGDB（external_games、Steam は external_game_source = 1）→ Twitch（igdb_id）。上位100のうち86本が結べた。
Twitch 側の Counter-Strike と Dota 2 は IGDB の ID が空なので手で対応を書いている（`STEAM_TO_TWITCH`）。
同じ理由で、この2本は「IGDB の ID が空＝ゲームではない分類」の判定からも例外にしている（`isRealGame`）。
以前はこの判定でゲームランキングから抜け落ちていた。Twitch の視聴者数はゲームごとに上位100配信を数える
（複数のゲームをまとめて聞くと、小さな配信の多いゲームが3分の1ほどしか数えられなかった）。

App Store の順位は、Apple が Cloudflare のサーバーからの RSS の読み取りを不安定に拒否する
（2026-10-11。ブラウザの User-Agent を付けても通ったり通らなかったり）ため、GitHub Actions
（`.github/workflows/appstore.yml`）が GitHub の回線で RSS を取り、`/api/cron/appstore` に
POST で送って保存する。保存先は Steam・Roblox と同じ `play_titles` / `play_snapshots`
（platform は `appstore_grossing` / `appstore_free`、人数は NULL で順位だけ、開発元は `play_titles.developer`）。
ワークフローは cron-worker が毎時8分に GitHub の API（workflow_dispatch）で動かす。GitHub 自身の schedule は
4〜5時間おきにしか動かなかったので外した。鍵は cron-worker の Secret `GITHUB_TOKEN`（Actions の読み書きだけ・
game-trends だけに使える。期限 2027-10-12。切れたら作り直して入れ直す。無いあいだは App Store の収集が止まる）。
ページは12時間以内の記録なら出す。
サイトの URL は Secret ではなく workflow に直接書いた（GitHub の `SITE_URL` は旧 Vercel のままかもしれないため）。

ゲームの画像はプラットフォームをまたいで URL だけ持ち、毎日マスタで上書きする（画像ファイルは保存しない）。
Steam のストアに画像が無いゲームは Twitch のパッケージ画像で代わりにしている。

## UIの約束ごと

ナビゲーションは `components/SiteHeader.tsx` に集約する。各ページに
「← 配信ランキング」のような戻りリンクを置かない。戻ることしかできず、
ゲーム一覧から配信者一覧へ移るのに一度トップへ戻る必要が出るため。

色は役割で決める。**紫は「現在地」と「hover」にだけ使う**。
使いすぎると「今どこにいるか」が伝わらなくなる。

| 役割                                 | 通常      | hover |
| ------------------------------------ | --------- | ----- |
| ナビの現在地                         | 紫 + 下線 | —     |
| 見出しの上の小さな英字（ページ名）   | 紫        | —     |
| 選択中の切り替え・絞り込みボタン     | 紫の塗り  | —     |
| ナビのその他                         | グレー    | 白    |
| 本文中のリンク（ゲーム名・配信者名） | 白        | 紫    |
| 補助情報（視聴者数・日付）           | グレー    | —     |

リンクの印に `→` を使わない。矢印は方向を表す記号であって「リンク」の意味はなく、
色で示せば足りる。「もっと見る」のように矢印そのものに意味がある場合だけ使う。

配信者を出す場所には必ずアイコンを付ける。

サイトのアイコンは `design/icon.svg`（角丸の四角の中に輪と再生ボタン。2026-10-11 に決定）。
以前の「動画の枠の中で伸びる折れ線」は分析寄りに見えたので、主役の「配信を見る」を表す形にした。
絵を変えたら `npm run make:icons` で `app/icon.svg`・`favicon.ico`・`apple-icon.png` を作り直す。

見出しは `PageHeader` を使い、全ページで形をそろえる。
PC は「配信元の丸ボタン（左）／地域とカード・リスト（右）」を1行に並べる。スマホは上に固定する行を配信元だけに使い
（このサイトの主役なので全部見えるように）、地域とカード・リストはその下の固定しない行に置く。見出しは日本語（ライブランキング /
急上昇 / ゲームランキング / 配信者）、上に小さな英字を添える。地域は右上の `SegmentedTabs`
（ずっと2択のスイッチなのでつながった形）、配信元は下の `FilterPills`（ツイキャスなどで
増えていく選択肢なので、離れた丸ボタンで折り返せる形）。役割が違うので見た目も分ける。
配信元のアイコンは各サービスの色を使わず単色にする（紫で統一感を出すため）。

スマホ（sm 未満）だけの決まり：

- ナビは画面下に固定したタブバー（5つ。名前はどれも3文字で1つ約75px）。上の下線ナビだと「配信者」が画面外に切れていたため。
  上には代わりにサイトのアイコンと名前を出す。body に同じ高さの下余白を入れてある
- 配信元の丸ボタンと地域の切り替えを1行にまとめ、スクロールしても上に固定する。
  1行（約48px）を超えると画面を占めて見づらいので、スマホでは丸ボタンのアイコンを省く
- 見出しは小さめ（text-2xl）

配色は暗い背景だけ（`globals.css` で固定）。以前は端末がライトモードだと背景だけ白になり、
白い見出しや配信タイトルが読めなくなっていた。

ライブランキングは「カード」と「リスト」を切り替えられる（`?view=list`。リストは小さなサムネと大きな同接数で100件）。
既存の同接ランキングサイトのような一覧の需要に応えつつ、ナビは増やさない（スマホの下のタブは5つで、これ以上は窮屈なため）。
切り替えはアイコンだけ（ViewToggle）。重要度が地域より低いので目立たせない。

ゲームの総合ページの「いま話題のゲーム」は、総合にだけ置く（各タブはランキングだけ見たい人の場所なので足さない）。
高さは1列ぶん、スマホは横に送る帯。条件を満たすものが無い時間は枠ごと出さない（小さな動きで埋めない）。
比べるのは24時間前（同じ時刻）だけ。6時間前や18時間前と比べると、時間帯の違い（全世界の人数の1日の波、
日本の深夜と夜のゲームの顔ぶれ）を急上昇と見てしまった（2026-10-11 に試して確認）。
配信の急増は「人数」ではなく「全体に占める割合」で比べ、24時間前の記録の件数がいまの半分未満なら比べない
（記録の取りこぼしや記録の範囲を広げる前の時間と比べて、Apex を「配信が始まった」と誤って出したことがある）。

配信者の検索欄は、打つと候補が出て Enter で検索結果へ。候補は上位2,000人の一覧を最初に1回だけ読み、
絞り込みはブラウザでやる。打つたびにサーバーへ聞くと、1文字ごとにアカウントの表（2万行以上）を全部読むため
（`LIKE %…%` は索引が使えない）。

各ページの説明文に更新間隔と「◯分前」を出す（ライブ：Twitch 5分ごと / YouTube 毎時、
急上昇：毎時、ゲーム：5分ごと）。ランキングの鮮度が分かると信頼してもらいやすいため。
画像の入れ物には `bg-white/5` を敷き、読み込み中に真っ黒な四角が並ばないようにする。

## 禁止事項

- `.env.local` を読まない、内容を出力しない、コミットしない
- `getDbClient()`（書き込み含む）を `page.tsx` やクライアントコンポーネントで使わない
- 環境変数に `NEXT_PUBLIC_` を付けるのは公開してよい値のみ

## 環境変数

```
TWITCH_CLIENT_ID
TWITCH_CLIENT_SECRET
D1_API_TOKEN               D1 の HTTP API の鍵（Cloudflare の API トークン。D1 の編集だけを許可）。ビルド・next dev・スクリプト用。
                           本番の Worker はバインディングを使うので要らない。名前を CLOUDFLARE_API_TOKEN にしない（wrangler がデプロイに使ってしまう）
YOUTUBE_API_KEY
TWITCASTING_CLIENT_ID      ツイキャスのアプリ（https://twitcasting.tv/developer.php。Read only）
TWITCASTING_CLIENT_SECRET
KICK_CLIENT_ID             Kick のアプリ（https://kick.com/settings/developer。アプリ名は英数字のみ・2段階認証が必要）
KICK_CLIENT_SECRET
BLUESKY_HANDLE         Bluesky のボット（stream-trends.bsky.social）。Worker の Secret のみ
BLUESKY_APP_PASSWORD   ボット用のアプリパスワード（本パスワードではない）。Worker の Secret のみ
CRON_SECRET
```

本番の値は Cloudflare の Worker の Secret に置く。`.env.local` を変えたら、
プロジェクトのフォルダで `npx wrangler secret bulk .env.local` を実行すれば
まとめて反映される（値は表示されない。Secret の変更は即時反映でビルド不要）。
`cron-worker` には `CRON_SECRET`・`GITHUB_TOKEN`（App Store 用）・`HEALTHCHECKS_PING_KEY`（下の「収集の見張り」）を、
`cron-worker` フォルダで `npx wrangler secret put CRON_SECRET` のように1つずつ入れる（フォルダを間違えるとサイト側に入る）。
PowerShell 5.1 では `cd cron-worker && …` の `&&` が使えないので、`cd` と `npx …` を2行に分けて打つ。
GitHub Secrets（`CRON_SECRET` / `SITE_URL`）は手動実行のワークフロー用。
`BLUESKY_*` は手元から誤って投稿しないよう `.env.local` に入れず、`npx wrangler secret put BLUESKY_HANDLE` のように
個別に入れる（ヨルシカと同じ）。無いあいだは投稿しない。入れた後は
`npm run test:cron -- "bluesky?kind=live&dryRun=1" https://stream-trends.sukinote.com` で文面とログインだけ確かめられる。
投稿は cron-worker が呼ぶ時刻で決まる（日本時間8時：前日のまとめ、12・18・21時：いま見られている配信）。
本文は「10/16 21時 いま見られている配信」（朝は「10/16（金）の配信ランキング」）の見出し、空行、上位5人を「1位 名前 人数」で1人1行
（名前は12文字で切る）、空行、
ハッシュタグは #配信ランキング だけ（2026-10-16 に #配信トレンド から変えた。探す人がいる言葉にするため）。
配信者の名前のハッシュタグは付けない（オーナーの決定）。配信サイト名は本文に出さず、カードの画像に小さく出す。
配信タイトルは本文に入れず、カードの画像に任せる（2026-10-17。スマホでは1行に全角15〜17文字ほどしか入らず、
タイトルが2行に折り返してごちゃついた。オーナーの決定）。
投稿する前の文面と画像は `npm run bsky:preview`（本番。手元なら `-- http://localhost:8787`）で確かめられる。
文面を表示し、カードの画像を `.bsky-preview/` に保存する。スマホでの折り返しまでは再現できない。
カードの画像は、上位5人のアイコン・名前・タイトル・人数を並べたもの（`lib/og.tsx` の `rankingImage`）。
朝のまとめは日付ページの OGP 画像、いま見られている配信はその場で作って上げる。
画像を作る仕組み（satori）は WebP を読めない。Kick のアイコンは WebP なので、変換前の PNG の URL に直して使う（`kickOriginal`）。
また、要素の中身に数値をそのまま渡すと失敗するので、文字にして渡す。
配信タイトルは `lib/text.ts` の `shortTitle` で縮める（ハッシュタグ・絵文字・日時だけの括弧・末尾の出演者名の括弧を外す）。
12・18・21時は日本の配信の視聴者数を実測して決めた（2026-10-11、土日の1日分。1週間ほどたまったら見直す）。
同じ回は `bsky_posts`（day 列に日付か live-日付-時 が入る）を見て二重に投稿しない。
ハンドルは末尾まで必要（stream-trends.bsky.social）。「.」が無ければコードで .bsky.social を補う。

## デプロイ

**main に push すると、Cloudflare（Workers Builds）が自動でビルドして本番に出す。**
ビルドとデプロイのコマンドは `npx opennextjs-cloudflare build` / `deploy`
（Cloudflare の Worker `stream-trends` → Settings → Build に設定済み）。
手元から出すこともできる:

```
npm run preview   手元で Cloudflare と同じ環境（workerd）で動かして確認する
npm run deploy    OpenNext でビルドして本番にデプロイする（stream-trends.sukinote.com）
cd cron-worker && npm run deploy   cron の Worker をデプロイする
```

Windows では OpenNext のビルドがシンボリックリンクを作るため、Windows の
「開発者モード」をオンにしておく必要がある（設定 → システム → 詳細設定）。
cron-worker は自動デプロイの対象外（変更したら手元で `npm run deploy`）。
Vercel は GitHub と連携したままなので push すると動くが、アカウント停止中で無関係
（push のたびに「Production deployment failed」のメールが来るが無視してよい）。

## 収集の見張り（healthchecks.io）

**毎時の収集（Twitch・YouTube・ツイキャス・Kick）が止まると、数時間以内にオーナーにメールが届く。**
2026-10-28 からツイキャスの収集が2週間以上止まっていたのに、失敗が cron-worker のログに出るだけで誰も気づかなかった
（下の「今後の予定」16）ので、2026-11-14 に入れた。

仕組み：

```
毎時23分 cron-worker の checkHealth（cron-worker/src/index.ts）
  → サイトの /api/cron/health に「配信元ごとの最新の毎時の記録の時刻」を聞く
  → 140分より新しい → https://hc-ping.com/<Ping key>/stream-trends-<配信元>        （成功の合図）
    140分より古い・無い → https://hc-ping.com/<Ping key>/stream-trends-<配信元>/fail （失敗の合図。すぐメール）
```

- **「失敗したか」ではなく「新しい記録が入っているか」を見る。** API の失敗・成功したのに0件・サイトが落ちている・
  cron-worker や Cloudflare の Cron 自体が動かない、のどれでも気づける
- healthchecks.io（https://healthchecks.io 。無料の Hobbyist で見張り20個まで。ログインはオーナーの Gmail）は
  「決まった間隔で合図が来るか」を見張る外部のサービス。**合図が来ないこと自体で知らせる**ので、cron-worker ごと止まっても
  メールが届く（自前でメールを送る方式だと、送る側が止まると何も来ない）。止まっている間に毎時メールしない・
  直ったら知らせる、も向こうの仕組みで、cron-worker は状態を持たない
- 見張りは4つ（`stream-trends-twitch` / `-youtube` / `-twitcasting` / `-kick`）。最初の合図で自動で作られる（`?create=1`）。
  設定は **Period 1時間・Grace 1時間**（自動で作られると 1日・1時間 なので、作られた後に画面で直した）
- 知らせが届くまで：収集が止まると、最後の記録から約2.5〜3時間（2回続けて取りこぼした後の23分）。
  サイトや cron-worker が止まると、最後の合図から約2時間
- 140分にしたのは、1回だけの取りこぼし（一時的な API の不調・デプロイの瞬間）では知らせず、2回続けて記録が増えないと知らせるため。
  見張りの23分の時点での記録の古さは、1回取りこぼすと最大130分（Kick）、2回続けると最小153分（ツイキャス。収集に2〜3分かかり記録が50分台になる）。
  その間を取った（計算の表は cron-worker/src/index.ts の `DEFAULT_STALE_MINUTES`）。最初は90分にしていて、1回の取りこぼしで知らせる値だった
  （2026-11-15 に表を作って気づいた）。YouTube は記録の時刻（captured_at）を収集の途中で決めて後から書き込むので、
  23:38 UTC の記録が 23:47 にまだ見えなかったことがある（取りこぼしではなかった）。**収集の時刻を変えたら計算し直す**
- 2026-11-15 09:23（日本時間）に本番の見張りが初めて動き、4つとも「OK」の合図を送ったのを cron-worker のログ（`npx wrangler tail stream-trends-cron`）で確かめた
- メールの本文（Last Ping Body）に「twitcasting: 最新の記録 …（◯分前。140分より古いと止まったとみなす）」が載る。
  healthchecks.io の画面で見張りを開くと、毎時の合図とこの文の記録が見られる
- 鍵は cron-worker の Secret `HEALTHCHECKS_PING_KEY`（healthchecks.io の SETTINGS → Ping key）。知っている人は誰でも合図を送れるので秘密にする。
  無いあいだ見張りは何もしない
- 見張りの SQL は1回あたり約5,000行を読む（2026-11-14 の実測。1日約13万行で D1 の読み取り全体の0.4%ほど）。
  配信元ごとに `captured_at` の索引を新しい方から読み、その配信元の行が見つかったら止める（`LIMIT 1`）。
  GROUP BY でまとめて数えると、直近1時間だけで約5.7万行を読んだ
- 配信元を足したら、cron-worker の `WATCHED_PLATFORMS` にも足す（サイトの `PLATFORM_IDS` とは別に書いてある。
  サイト側で1つ抜けたときも「記録なし」として気づくため）
- ほかの収集（Steam・Roblox の人数、App Store、日ごとの集計、Bluesky の投稿）は見張っていない

**試し方（わざと止まったことにする）。** 本番に何も書き込まずに、本物のメールが届くかを確かめられる（2026-11-14 に実際に試して、4通届いた）：

1. `cron-worker/.dev.vars`（.gitignore 済み）に `CRON_SECRET=` と `HEALTHCHECKS_PING_KEY=` を書いておく
2. プロジェクトのフォルダで `npm run dev`（サイトを手元で動かす。D1 は HTTP API で本番を読む）
3. `cron-worker` フォルダで `npx wrangler dev --test-scheduled --port 8788 --var SITE_URL:http://localhost:3000 --var STALE_MINUTES:0`
   （`STALE_MINUTES:0` で「0分より古い記録は止まった」とみなす＝全部が止まった扱い）
4. ブラウザか curl で `http://localhost:8788/__scheduled?cron=health` を開く → 「DOWN | stream-trends-twitch」などのメールが4通届く
5. 戻すときは `--var STALE_MINUTES:0` を外して起動し直し、同じ URL を開く → 4つとも「元気」に戻り、
   「UP | stream-trends-twitch」などのメールが4通届く（止まっていた時間も書いてある。2026-11-14 に確認）

`cron=health` は見張りだけを動かす手元用の入口（`JOBS` の `health`。`wrangler.jsonc` の triggers に無いので本番では動かない）。
`cron=23 * * * *` で試すと、Twitch の収集まで本番の D1 に書き込んでしまう。
**`wrangler dev` を止めたつもりでも、裏の workerd が 8788 番を持ったまま残ることがある**（2026-11-14。前の設定のまま動いた）。
起動し直すときは、ポートが空いているか確かめる（PowerShell で `Get-NetTCPConnection -LocalPort 8788 -State Listen`）。

## Google 検索に載せるページ（2027-01-01）

**2026-10-22 ごろから、Google 検索にほぼ出なくなった。** Search Console では、登録済みページの最後のクロールが 10/22 で止まり、
トップページも「クロール済み - インデックス未登録」。手動ペナルティ・削除申請は無く、公開 URL テストは通る（読めない・止めているのではない）。
別に作ったヨルシカのサイトも同じ時期に消えたので、`sukinote.com` 全体の評価が低いと見ている（Google は理由を出さないので推定）。

そこで、検索に載せる配信者を絞った：

- 基準は `lib/account-stats.ts` の `SEARCH_RULE`（日本の配信者で、直近14日に5日以上配信し、平均同接300人以上）。
  sitemap（平均同接の多い順。上限は台帳の `sitemapAccounts`）と、ページの noindex（`searchRobots`）の両方がこれを使う。
  以前の sitemap は配信時間の長い順で、900人の約6割が平均同接100人未満だった
- 名寄せ済みの人（`/creators/[id]`）は基準に関係なく載せる
- noindex のページを robots.txt で止めない（読めないと noindex も伝わらない）
- 期間は「集計がある最新の日」から数え、DB が読めないときは noindex を付けない（不調のときに全ページが検索から消えないように）
- 300人・5日は Google の基準ではなくこちらの判断。効果は Search Console のクロール数（設定 → クロールの統計情報）と登録済みの数で見る

## 名寄せ（クロスプラットフォームの人物統合）の手順

機械が候補を集めて判定し、人間が確認してから確定する半自動方式。
自動で紐付けないのは、間違った紐付けがそのまま本番に出てしまうため。
見逃し（本人なのに紐付けない）は誰も気づかず後から足せるが、
誤り（別人を紐付けた）はサイトに嘘が出る。この2つは対称ではない。

```
1. npm run links:probe -- 70                    安い手段で当てる（1人1ユニット）
2. npm run suggest-links -- 25                  取りこぼしを検索で拾う（1人で検索1回。1日28人まで）
3. npm run links:review                         判定と根拠を表示（50件1ユニット）
4. npm run links:confirm -- 4 5:clip 9:reject   確定・却下する
5. npm run links:undo -- 4                      確定を取り消す
6. npm run links:add -- <login> <YouTubeのURL>  検索で出ない人を手動登録
7. npm run links:rename -- <creator_id> <名前>  creatorの表示名を直す
8. npm run links:twitcasting -- 50              ツイキャスの候補（Twitch の login と同じ ID）を集めて判定
9. npm run links:kick                            Kick の候補（Twitch の login・ツイキャスの ID と同じ名前）を集めて判定
                                                 確定は links:confirm（YouTube と共通）
```

### 安い手段から順に試す

`search.list` は1日100回まで（cron が72回使う）、`channels.list` は50件で1ユニット（1日10,000）。
使える量がまるで違うので、必ず `links:probe` を先に回す。

| 手段                                       | コスト       | 的中率（実測）          |
| ------------------------------------------ | ------------ | ----------------------- |
| `links:probe`（loginをハンドルとして引く） | 1人1ユニット | 上位層で44%、下位層で3% |
| `suggest-links`（表示名で検索）            | 1人で検索1回 | 1人あたり候補3件        |

的中率が上位層に偏るのは、上位の配信者ほどYouTubeを持ち、名前も揃えているため。
下位に手を伸ばしても収穫が薄いので、上位100人を埋める方針にしている。

表示名をハンドルとして引く案も測ったが 2/21 と精度が低く不採用
（`@はんじょう` は無関係な「カニかま」というチャンネルが取得済みだった）。

### links:review の判定ルール

根拠の強い順に見る。AIではなくルールベースにしているのは、
判定根拠が出力に残り、間違えたときに原因を特定して直せるため。

1. 説明欄に**別の** `twitch.tv/<login>` → 別人（却下を提案）
2. 登録者100人未満 → 実質空のチャンネル（却下を提案）
3. タイトルに「切り抜き/まとめ/ダイジェスト」→ `clip`
4. タイトルに「アーカイブ/保管庫/録画」→ `archive`
5. 名前をそのまま含む、または類似度0.7以上 → `self`
6. 説明欄のキーワード → `clip` / `archive`（弱い根拠）

タイトルと説明欄でキーワードの重みを分けているのは、本人チャンネルの
説明欄に「切り抜き歓迎」と書かれていることがあり、説明欄だけで判定すると
本人を切り抜きと誤判定するため（実際に3件の誤判定を確認して修正した）。

`source='handle'`（probe由来）の候補は◎相当として扱う。
`@<login>` というハンドルは本人しか取得できないので、名前が全く違っていても
本人とみなせる（`@stylishnoob4` → 「関優太」のような本名チャンネル）。

### 機械が苦手な対応

文字列の類似度では測れないものが残る。ここは人が見る。

```
mago2dgod       → マゴ /MAGO         ローマ字 → カナ
mago2dgod       → 2D神ちゃんねる      2dgod → 2D神（意味の対応）
jasper7se       → じゃすぱーちゃんねる 英語 → カナ
tonakaito_hendy → カイトです          本人の別chが「…Gameです」で命名が揃う
aria_konkon     → こんぬき屋          「◯◯ぬき」= 切り抜きの慣習的な命名
```

決め手にならないときは、YouTubeの**動画タイトルを3つ見る**のが早い。
チャンネル名や説明文は飾れるが、動画タイトルは中身そのもの。
「その配信者が何を配信しているか」は `live_snapshots` に毎時保存してあるので、
外部を調べる前に手元のDBで照合できる。

### 運用上の注意

却下（rejected）も `link_candidates` に記録として残す。削除すると
`suggest-links` が次回また同じ人を検索してクォータを無駄にするため。
`suggest-links` の絞り込みが `source='name_search'` を見ているのは、
probeの結果がある人でも検索は妨げないようにするため。

**`links:confirm` は関係を省くと `self` になる。** 却下のつもりで
`158` と書くと「本人」として紐付いてしまう（実際に17件やらかした）。
`links:review` が出力するコマンドをそのまま使い、手で書き直さないこと。
やらかしたら `links:undo` で戻せる。

名寄せ済みのアカウントの一覧は1時間作り置きしている（`lib/creators.ts` の `getLinkedAccounts`）ので、
確定・取り消しがトップや急上昇のリンクに出るまで最大1時間かかる。

`links:undo` は、配信履歴（`live_snapshots`）を持つアカウント行は削除せず
紐付けだけ外す。cronが集めた履歴を失わないため。

## 今後の予定

1. ~~前日比・急上昇の実装~~ 実装済み（`/trending`）
2. ~~ツイキャス統合~~ 2026-10-11 に実装（収集・ライブ・急上昇・配信者ページ・名寄せ）
3. ~~Kick統合~~ 2026-10-11 に統合（収集・ライブ・急上昇・配信者ページ・ゲーム・名寄せ）。
   迷惑系配信者が気になり一度は保留にしたが、除外・フィルターはかけない形で入れた（上の「Kick」の項）
4. ~~`platform` 列によるスキーマ統合~~ 実装済み
   （プラットフォーム横断の総合ランキングは `app/page.tsx` で実現済み）
5. ~~クロスプラットフォームの名寄せ~~ 半自動の仕組みを実装済み。
   上位100人のうち88人、上位50人のうち49人が紐付け済み（creators 98人）。
   bio欄やlinktreeからの候補収集（`source=bio_link`）は未着手。
   調査したところTwitchのプロフィールにURLを書いている人は50人中5人しかおらず、
   リンクはAPIで取れないPanelsに置かれているため、優先度は低い
6. ~~YouTubeの配信者手動登録~~ `links:add` で実装済み
7. 旧テーブル（`streamers`系/`youtube_streamers`系）の削除（移行が安定したら）
8. ~~保存データの間引き~~ 日ごとの集計（`daily_stats`）を作り、毎時の記録は90日で消す形にした
   （日本語の配信を全部記録するようになり、量が約3倍になったため早めに入れた）
9. ~~表示のたびに YouTube API を呼んでいた~~ fetch に revalidate を付けて作り置き済み。
   急上昇の SQL が全履歴を読んでいたのも、時間の範囲で絞るように直した
   （`lib/snapshot-range.ts`）。新しい SQL を書くときも、live_snapshots は
   必ず captured_at の範囲か最新時刻の一致で絞ること（全件を読むと遅く、DB の読み取り枠も減る）
10. ~~ヨルシカのサイトも Cloudflare に移す~~ 移行済み（https://yorushika.sukinote.com）
11. ~~アクセス解析~~ Cloudflare Web Analytics の自動設定（sukinote.com 単位）で計測中。
    Cloudflare が配信時にスクリプトを差し込むので、コードには書かない（書くと二重計測になる）。
    新しいサブドメインのサイトも自動で対象になる
12. ~~デプロイの自動化~~ Workers Builds で main への push ごとに自動デプロイ
13. ~~Turso の読み取りの測定（2026-10-18）~~ 測らないまま D1 に移したので、やめた（2026-11-13）。
    D1 での読み取りは `npx wrangler d1 info stream-trends`（2026-11-13 の直近24時間で約3,000万行。込みの枠 月250億行の約4%）
14. **配信者の診断（後でやる。2026-10-18 オーナーと方針を決めた）**
    - 好きな配信者を選ぶと、共通点（よく遊ぶゲーム・配信する時間帯・1回の配信の長さ・配信元・規模）から似た配信者をすすめる。
      選んだ人より小さい人も出す（知っている人だけでは発見にならないため）
    - 「あなたが配信者ならどのタイプ？」は質問に答えるだけの診断。タイプ名は性格ではなく配信の記録の傾向で付け
      （「夜ふかし長時間・FPS中心」など）、悪口に聞こえる名前は作らない（実在の人にレッテルを貼らないため）
    - 置き場所は「配信者」の中の切り替え（さがす ／ 似た人を見つける。`SummaryTabs` と同じ形）。
      下のタブは5つのまま増やさず、「その他」も作らない（何でも入る箱になり、押されないため）
    - 配信者ページの「同じゲームを配信している人」（`SameGameStreamers`）を、同じ計算の「この人に似た配信者」に作り替える
      （Google から配信者ページに直接来る人にも届くため）
    - 似ている度合いの計算は純粋な関数に切り出し、自動テスト（Vitest）を書く。このリポジトリで最初のテストにする
15. **Turso の後片付け（D1 に移した 2026-11-07 から1週間ほど様子を見てから）**
    - 2026-11-13 に D1 の様子を確かめた: Twitch・YouTube・Kick の毎時の収集と日ごとの集計は動いている。
      読み取り 1日約3,000万行・書き込み 1日約44万行（どちらも込みの枠に収まる）
    - ~~`lib/db.ts` の Turso の分かれ道と `DB_BACKEND`、移行の確認用の `DB_LOG_FILE`、`scripts/db.mjs` の Turso、`@libsql/client`~~ 2026-11-13 に外した
    - ~~`DB_BACKEND`・`TURSO_*` の Secret とビルド変数と `.env.local` の行~~ 2026-11-15 に消した（新しい版が本番に出たのを確かめてから）
    - 2026-11-14 の Turso の使用量（11月の請求期間）: 読み取り 2.08億行（配信トレンド 2.07億・ヨルシカ 120万）・書き込み 296万行・容量 410MB。
      無料プランの上限（読み取り月5億行・書き込み月1,000万行・容量5GB）に収まる。プランは Developer（月 $5.99。11月分は請求済み）
    - ~~Turso を無料プランに戻す~~ 2026-11-15 に Downgrade した（Billing → Change Plan → Free → Downgrade。確認の画面では「Starter」と出るが、Free の旧名）。
      **すぐには変わらず、今の請求期間の終わりの 2026-12-01 に Free（Starter）になる**（Billing の「Scheduled plan change」に出る）。
      11月はそれまで Developer のまま（11月分 $5.99 は支払い済み。12月からは請求されない見込み）
    - 12月に入ったら: Billing で Free になっているか、ヨルシカのニュース収集が Turso に書けているかを確かめる
    - 配信トレンドの Turso の DB を消す時期はオーナーが決める（消す前に `/dump` で SQL を取って残しておく）
16. ~~ツイキャスの収集が 2026-10-28 から止まっていた~~ 2026-11-14 に直した。
    - 最後の記録は 2026-10-28 09:48（日本時間）。ツイキャス API が `401 Invalid token`（code 1000）を返していた
    - 原因: `.env.local` と Worker の Secret の `TWITCASTING_CLIENT_SECRET` が、開発者ページ（https://twitcasting.tv/developer.php →「配信トレンド」）の値と違っていた
      （ClientID は同じ。アプリは有効で、ページの最終更新は 2026-10-11 のまま）。なぜ違う値になったかは分からない
    - 直し方: オーナーがページの値を `.env.local` に貼り、`npx wrangler secret put TWITCASTING_CLIENT_SECRET` で本番に入れた（ビルド不要）。
      収集を手で1回呼んで、D1 に100件入ったのを確かめた。止まっていた 10/28〜11/14 の記録は取り戻せない
    - 失敗は cron-worker のログ（observability）に出るだけで、誰にも知らされず2週間以上気づかなかった。
      ~~収集が止まったら気づける仕組み~~ 2026-11-14 に healthchecks.io での見張りを入れた（上の「収集の見張り」）

## 方針

Twitch単体では本家に機能で勝てない。
**複数プラットフォームの横断**と**履歴データによる前日比**で差別化する。
