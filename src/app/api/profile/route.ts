import { jsonError } from "@/lib/http";
import { invalidQuery, respondBrowse } from "@/server/browse";
import { loadProfile, profileQuery } from "@/server/people";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const input = profileQuery.safeParse(Object.fromEntries([...url.searchParams].filter(([, v]) => v !== "")));
  if (!input.success) return invalidQuery(input.error);
  let missing = false;
  const res = await respondBrowse(async () => {
    const view = await loadProfile(input.data.wallet);
    missing = view === null;
    return view;
  });
  return missing ? jsonError(404, "NOT_FOUND", "No Polymarket profile for this wallet") : res;
}
