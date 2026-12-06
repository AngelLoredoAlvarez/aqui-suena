import { D1SupportConversations } from "@aqui-suena/api/infrastructure/support/d1/d1-support-conversations";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";

export async function runSupportConversationCleanup(env: WorkerEnv): Promise<void> {
  try {
    await new D1SupportConversations(env.aqui_suena_db).deleteExpired(new Date());
  } catch (error) {
    console.error(
      `worker: support conversation cleanup failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }
}
