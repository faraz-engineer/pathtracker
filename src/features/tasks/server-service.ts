import { taskSchema, validateServerInput } from "@/lib/validations/entities";

export interface TaskRecord {
  id: string;
  user_id: string;
  milestone_id: string | null;
  title: string;
  track: string;
  priority: string;
  status: string;
  due_date: string | null;
  is_today_focus: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ScopedQueryResult<T> {
  data: T | null;
  error: string | null;
  status: number;
  fieldErrors?: Record<string, string>;
}

export interface TasksDbClient {
  listByUser(
    userId: string
  ): Promise<{ data: TaskRecord[] | null; error: { message: string } | null }>;
  insertForUser(
    row: Omit<TaskRecord, "id" | "created_at" | "updated_at">
  ): Promise<{ data: TaskRecord | null; error: { message: string } | null }>;
}

/**
 * Fetches tasks strictly scoped to the authenticated user's ID.
 */
export async function listUserTasks(
  db: TasksDbClient,
  authenticatedUserId: string | null
): Promise<ScopedQueryResult<TaskRecord[]>> {
  if (!authenticatedUserId) {
    return { data: null, error: "Authentication required.", status: 401 };
  }

  const { data, error } = await db.listByUser(authenticatedUserId);
  if (error) {
    return { data: null, error: "Unable to load tasks.", status: 500 };
  }

  return { data: data ?? [], error: null, status: 200 };
}

/**
 * Validates task input with Zod on the server, ignores any caller-supplied user_id,
 * and inserts strictly under authenticatedUserId.
 */
export async function createUserTask(
  db: TasksDbClient,
  authenticatedUserId: string | null,
  rawInput: unknown
): Promise<ScopedQueryResult<TaskRecord>> {
  if (!authenticatedUserId) {
    return { data: null, error: "Authentication required.", status: 401 };
  }

  const validated = validateServerInput(taskSchema, rawInput);
  if (!validated.ok) {
    return {
      data: null,
      error: validated.error,
      status: 400,
      fieldErrors: validated.fieldErrors,
    };
  }

  const { data, error } = await db.insertForUser({
    user_id: authenticatedUserId,
    milestone_id: validated.data.milestoneId,
    title: validated.data.title,
    track: validated.data.track,
    priority: validated.data.priority,
    status: validated.data.status,
    due_date: validated.data.dueDate,
    is_today_focus: validated.data.isTodayFocus,
  });

  if (error || !data) {
    return { data: null, error: "Unable to save task.", status: 500 };
  }

  return { data, error: null, status: 201 };
}
