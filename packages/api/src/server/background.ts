export interface BackgroundTasks {
  run(task: Promise<unknown>): void;
}

export function waitUntilBackground(ctx: ExecutionContext): BackgroundTasks {
  return {
    run(task) {
      ctx.waitUntil(task);
    },
  };
}

export const noopBackgroundTasks: BackgroundTasks = {
  run() {},
};
