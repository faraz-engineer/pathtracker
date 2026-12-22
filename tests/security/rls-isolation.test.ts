import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import {
  createUserTask,
  listUserTasks,
  type TaskRecord,
  type TasksDbClient,
} from "@/features/tasks/server-service";

const USER_A_ID = "11111111-1111-4111-8111-111111111111";
const USER_B_ID = "22222222-2222-4222-8222-222222222222";

/**
 * Simulates Postgres RLS enforcement (auth.uid() = user_id) on a shared tasks store.
 */
function createRlsSimulatingTasksDb(
  rows: TaskRecord[],
  actingAuthUid: string | null
): TasksDbClient {
  return {
    async listByUser(requestedUserId: string) {
      const visible = rows.filter(
        (row) => row.user_id === actingAuthUid && row.user_id === requestedUserId
      );
      return { data: visible, error: null };
    },
    async insertForUser(row) {
      if (!actingAuthUid || row.user_id !== actingAuthUid) {
        return {
          data: null,
          error: { message: 'new row violates row-level security policy for table "tasks"' },
        };
      }
      const created: TaskRecord = {
        id: `task-${rows.length + 1}`,
        ...row,
      };
      rows.push(created);
      return { data: created, error: null };
    },
  };
}

describe("Cross-User Data Isolation (Server & RLS Enforcement)", () => {
  it("prevents User B from reading User A's rows and blocks unauthenticated reads", async () => {
    const sharedRows: TaskRecord[] = [];
    const dbAsUserA = createRlsSimulatingTasksDb(sharedRows, USER_A_ID);
    const dbAsUserB = createRlsSimulatingTasksDb(sharedRows, USER_B_ID);
    const dbUnauth = createRlsSimulatingTasksDb(sharedRows, null);

    const created = await createUserTask(dbAsUserA, USER_A_ID, {
      title: "Map FFC Ammonia DCS logs to SAP PM",
      track: "ffc_plant",
      priority: "high",
      status: "todo",
      isTodayFocus: true,
    });

    expect(created.status).toBe(201);
    expect(created.data?.user_id).toBe(USER_A_ID);

    // User A sees their own task
    const userARead = await listUserTasks(dbAsUserA, USER_A_ID);
    expect(userARead.status).toBe(200);
    expect(userARead.data).toHaveLength(1);

    // User B sees 0 tasks — cannot read User A's task
    const userBRead = await listUserTasks(dbAsUserB, USER_B_ID);
    expect(userBRead.status).toBe(200);
    expect(userBRead.data).toHaveLength(0);

    // Even if a buggy query passed USER_A_ID while authenticated as User B, RLS blocks it
    const userBSpoofedQuery = await listUserTasks(dbAsUserB, USER_A_ID);
    expect(userBSpoofedQuery.data).toHaveLength(0);

    // Unauthenticated call is rejected with 401
    const unauthRead = await listUserTasks(dbUnauth, null);
    expect(unauthRead.status).toBe(401);
    expect(unauthRead.data).toBeNull();
  });

  it("ignores any caller-supplied user_id spoofing during task creation", async () => {
    const sharedRows: TaskRecord[] = [];
    const dbAsUserB = createRlsSimulatingTasksDb(sharedRows, USER_B_ID);

    const result = await createUserTask(dbAsUserB, USER_B_ID, {
      user_id: USER_A_ID,
      userId: USER_A_ID,
      title: "Prepare PARCO IT MTO aptitude mock",
      track: "mto_prep",
      priority: "medium",
      status: "todo",
      isTodayFocus: false,
    });

    expect(result.status).toBe(201);
    expect(result.data?.user_id).toBe(USER_B_ID);
    expect(sharedRows[0]?.user_id).toBe(USER_B_ID);
  });
});

// Optional live Postgres RLS integration test when test credentials are provided
const liveUrl = process.env.SUPABASE_TEST_URL;
const liveAnonKey = process.env.SUPABASE_TEST_ANON_KEY;
const liveServiceKey = process.env.SUPABASE_TEST_SERVICE_ROLE_KEY;
const hasLiveSupabase = Boolean(liveUrl && liveAnonKey && liveServiceKey);

describe.runIf(hasLiveSupabase)("Live Supabase Postgres RLS Isolation", () => {
  it("blocks User B from reading or mutating User A's rows in Postgres", async () => {
    const admin = createClient(liveUrl!, liveServiceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const emailA = `rls-a-${Date.now()}@example.com`;
    const emailB = `rls-b-${Date.now()}@example.com`;
    const password = "TestPassword!2028";

    const userARes = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
    });
    const userBRes = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
    });

    const userAId = userARes.data.user?.id;
    const userBId = userBRes.data.user?.id;
    expect(userAId).toBeTruthy();
    expect(userBId).toBeTruthy();

    try {
      const clientA = createClient(liveUrl!, liveAnonKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const clientB = createClient(liveUrl!, liveAnonKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      await clientA.auth.signInWithPassword({ email: emailA, password });
      await clientB.auth.signInWithPassword({ email: emailB, password });

      const insertA = await clientA
        .from("tasks")
        .insert({
          user_id: userAId,
          title: "Confidential User A Task",
          track: "mto_prep",
        })
        .select("*")
        .single();

      expect(insertA.error).toBeNull();
      const rowId = insertA.data?.id as string;

      // User B cannot read User A's row
      const readByB = await clientB.from("tasks").select("*").eq("id", rowId);
      expect(readByB.error).toBeNull();
      expect(readByB.data).toHaveLength(0);

      // User B cannot insert a row claiming user_id = userAId
      const spoofInsert = await clientB.from("tasks").insert({
        user_id: userAId,
        title: "Spoofed Insert",
        track: "mto_prep",
      });
      expect(spoofInsert.error).not.toBeNull();

      // User B cannot update or delete User A's row
      const updateByB = await clientB
        .from("tasks")
        .update({ title: "Tampered" })
        .eq("id", rowId)
        .select("*");
      expect(updateByB.data ?? []).toHaveLength(0);

      const deleteByB = await clientB.from("tasks").delete().eq("id", rowId).select("*");
      expect(deleteByB.data ?? []).toHaveLength(0);
    } finally {
      if (userAId) await admin.auth.admin.deleteUser(userAId);
      if (userBId) await admin.auth.admin.deleteUser(userBId);
    }
  });
});
