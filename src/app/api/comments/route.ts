import { invalidQuery, respondBrowse } from "@/server/browse";
import { commentsQuery, loadComments } from "@/server/discover";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const input = commentsQuery.safeParse(Object.fromEntries([...url.searchParams].filter(([, v]) => v !== "")));
  if (!input.success) return invalidQuery(input.error);
  return respondBrowse(() => loadComments(input.data));
}
