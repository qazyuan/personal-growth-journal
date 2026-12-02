import { requireUser } from "../../../lib/supabase-server";
import { normalizeTags } from "../../../lib/tags";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { data, error } = await auth.client.from("journal_tags").select("name").eq("user_id", auth.userId).order("name").limit(1000);
  if (error) return Response.json({ message: "读取标签失败，请确认已执行标签列表迁移" }, { status: 503 });
  return Response.json({ tags: data.map((row) => row.name) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const body = await request.json().catch(() => null);
  let name: string;
  try {
    const tags = normalizeTags([body?.name]);
    if (tags.length !== 1) throw new Error("请输入标签名称");
    name = tags[0]!;
  } catch (error) { return Response.json({ message: error instanceof Error ? error.message : "标签无效" }, { status: 400 }); }
  const { error } = await auth.client.from("journal_tags").insert({ user_id: auth.userId, name });
  if (error && error.code !== "23505") return Response.json({ message: "新增标签失败，请稍后重试" }, { status: 503 });
  return Response.json({ name });
}
