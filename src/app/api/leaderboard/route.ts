import { invalidQuery, respondBrowse } from "@/server/browse";
import { leaderboardQuery, loadLeaderboard } from "@/server/people";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const input = leaderboardQuery.safeParse(Object.fromEntries([...url.searchParams].filter(([, v]) => v !== "")));
  if (!input.success) return invalidQuery(input.error);
  return respondBrowse(() => loadLeaderboard(input.data));
}
