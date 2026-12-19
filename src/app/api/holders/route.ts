import { invalidQuery, respondBrowse } from "@/server/browse";
import { holdersQuery, loadHolders } from "@/server/discover";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const input = holdersQuery.safeParse(Object.fromEntries([...url.searchParams].filter(([, v]) => v !== "")));
  if (!input.success) return invalidQuery(input.error);
  return respondBrowse(() => loadHolders(input.data.conditionId));
}
