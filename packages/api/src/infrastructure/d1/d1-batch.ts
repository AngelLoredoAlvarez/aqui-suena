export const D1_BOUND_PARAMETER_LIMIT = 100;

export function selectInChunks(
  ids: readonly string[],
  chunkSize: number = D1_BOUND_PARAMETER_LIMIT,
): string[][] {
  const chunks: string[][] = [];

  for (let index = 0; index < ids.length; index += chunkSize) {
    chunks.push(ids.slice(index, index + chunkSize));
  }

  return chunks;
}

export function placeholders(count: number): string {
  return Array.from({ length: count }, () => "?").join(", ");
}
