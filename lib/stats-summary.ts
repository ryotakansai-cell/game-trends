import { unstable_cache } from "next/cache";
import { getDbClient } from "@/lib/db";
import { jstDay } from "@/lib/snapshot-range";
import { getDayRange } from "@/lib/daily";

// 配信者ページの先頭に出す「要約」の材料（日本の配信者の中の順位・前の30日との比較）。
// 検索で「〇〇 同接」と調べて来た人に、ページの一番上で答えるため（2026-11-25）。
// 数字の期間は配信の記録（lib/account-stats.ts の getAccountStats）と同じ「昨日までの30日」にそろえる。

const DAY = 24 * 3600 * 1000;

/** 今日から数えて fromAgo 日前〜toAgo 日前（日本時間の日付。どちらも含む） */
function dayWindow(fromAgo: number, toAgo: number) {
  return {
    first: jstDay(new Date(Date.now() - fromAgo * DAY)),
    last: jstDay(new Date(Date.now() - toAgo * DAY)),
  };
}

/** 順位に入れる最低の配信時間。1回だけの大型配信（数時間で数万人）が上に並ぶのを防ぐ */
const MIN_HOURS = 10;
/** 作り置きに持つ人数。これより下の人には順位を出さない（作り置きを小さく保つため） */
const RANK_LIMIT = 1000;

type RankTable = { total: number; ranks: [string, number][] };

/** 日本の配信者を、直近30日の平均同接（配信時間で重み付け）で並べる。
 *  名寄せ済みの人は、配信時間が一番長いアカウントの数字で並べる
 *  （/creators/[id] が数字とグラフを出すアカウントと同じ決め方。ページの数字と順位が食い違わないように）。
 *  先に daily_stats だけで集計してから accounts と結ぶ。結んでから集計すると、
 *  同じ結果で読む行数が約1.5倍だった（2026-11-25 の実測で 110万行 → 73万行。期間内の集計は約34万行） */
async function queryRanks(): Promise<RankTable> {
  const { first, last } = dayWindow(30, 1);
  const db = getDbClient();
  const r = await db.execute({
    sql: `WITH s AS (
            SELECT account_id, SUM(avg_viewers * hours_live) AS vh, SUM(hours_live) AS h
            FROM daily_stats
            WHERE day >= ? AND day <= ?
            GROUP BY account_id
            HAVING h >= ?
          )
          SELECT a.id, a.creator_id, s.vh / s.h AS v, s.h AS h
          FROM s JOIN accounts a ON a.id = s.account_id
          WHERE a.relation = 'self' AND (
            a.language = 'ja'
            OR a.id IN (SELECT account_id FROM youtube_watch)
            OR a.creator_id IS NOT NULL
          )`,
    args: [first, last, MIN_HOURS],
  });

  // 人ごとに、配信時間が一番長いアカウントを残す（Map は C# の Dictionary）
  const byPerson = new Map<string, { v: number; h: number }>();
  for (const row of r.rows) {
    const key = row.creator_id === null ? `a${row.id}` : `c${row.creator_id}`;
    const cur = { v: Number(row.v), h: Number(row.h) };
    const prev = byPerson.get(key);
    if (!prev || cur.h > prev.h) byPerson.set(key, cur);
  }

  const sorted = [...byPerson.entries()].sort((x, y) => y[1].v - x[1].v);
  return {
    total: sorted.length,
    ranks: sorted
      .slice(0, RANK_LIMIT)
      .map(([key], i) => [key, i + 1] as [string, number]),
  };
}

// 日ごとの集計から作るので、毎朝の集計で1日1回しか変わらない。
// 鍵に「集計がある最新の日」を入れ、新しい日の集計が入ったときだけ作り直す（lib/streamer-list.ts と同じ）
const cachedRanks = unstable_cache(
  async (_lastDay: string) => queryRanks(),
  ["avg-viewer-ranks"],
  { revalidate: 86400 },
);

export type RankInfo = { rank: number; total: number };

/** その人の順位。上位 RANK_LIMIT 人に入っていなければ null */
export async function getAvgViewerRank(
  accountId: number,
  creatorId: number | null,
): Promise<RankInfo | null> {
  const lastDay = (await getDayRange())?.last ?? "";
  const table = await cachedRanks(lastDay);
  const key = creatorId === null ? `a${accountId}` : `c${creatorId}`;
  const hit = table.ranks.find(([k]) => k === key);
  return hit ? { rank: hit[1], total: table.total } : null;
}

/** 前の30日（31〜60日前）の平均同接。記録が MIN_HOURS 時間未満なら比べない（null）。
 *  1アカウントの30行を読むだけ */
export async function getPreviousAvgViewers(
  accountId: number,
): Promise<number | null> {
  const { first, last } = dayWindow(60, 31);
  const db = getDbClient();
  const r = await db.execute({
    sql: `SELECT SUM(avg_viewers * hours_live) AS vh, SUM(hours_live) AS h
          FROM daily_stats
          WHERE account_id = ? AND day >= ? AND day <= ?`,
    args: [accountId, first, last],
  });
  const h = Number(r.rows[0]?.h ?? 0);
  if (h < MIN_HOURS) return null;
  return Math.round(Number(r.rows[0].vh) / h);
}

export type StatsSummary = { rank: RankInfo | null; prevAvg: number | null };

/** 要約の材料をまとめて取る。どちらか失敗してもページは止めない */
export async function loadStatsSummary(
  accountId: number,
  creatorId: number | null,
): Promise<StatsSummary> {
  const [rank, prevAvg] = await Promise.all([
    getAvgViewerRank(accountId, creatorId).catch(() => null),
    getPreviousAvgViewers(accountId).catch(() => null),
  ]);
  return { rank, prevAvg };
}
