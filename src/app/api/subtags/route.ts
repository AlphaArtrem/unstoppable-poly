import { invalidQuery, respondBrowse } from "@/server/browse";
import { subtagsQuery, loadSubTags } from "@/server/discover";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const input = subtagsQuery.safeParse(Object.fromEntries([...url.searchParams].filter(([, v]) => v !== "")));
  if (!input.success) return invalidQuery(input.error);
  return respondBrowse(() => loadSubTags(input.data.tag));
}
