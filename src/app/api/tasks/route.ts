import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import {
  createUserTask,
  listUserTasks,
  type TaskRecord,
  type TasksDbClient,
} from "@/features/tasks/server-service";

async function createTasksDbAdapter(): Promise<TasksDbClient> {
  const supabase = await createSupabaseServerClient();

  return {
    async listByUser(userId: string) {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      return { data: (data as TaskRecord[] | null) ?? null, error };
    },
    async insertForUser(row) {
      const { data, error } = await supabase.from("tasks").insert(row).select("*").single();
      return { data: (data as TaskRecord | null) ?? null, error };
    },
  };
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = await createTasksDbAdapter();
  const result = await listUserTasks(db, user.id);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ data: result.data }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const clientIp = extractClientIp(request.headers);
  const limit = globalRateLimiter.check(`api:tasks:post:${clientIp}`, API_MUTATION_LIMIT);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const db = await createTasksDbAdapter();
  const result = await createUserTask(db, user.id, body);
  if (result.error) {
    return NextResponse.json(
      { error: result.error, fieldErrors: result.fieldErrors },
      { status: result.status }
    );
  }

  return NextResponse.json({ data: result.data }, { status: 201 });
}
