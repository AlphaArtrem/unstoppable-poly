import { invalidQuery, respondBrowse } from "@/server/browse";
import { extraQuery, loadEventExtra } from "@/server/discover";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const input = extraQuery.safeParse(Object.fromEntries([...url.searchParams].filter(([, v]) => v !== "")));
  if (!input.success) return invalidQuery(input.error);
  return respondBrowse(() => loadEventExtra(input.data.slug));
}
