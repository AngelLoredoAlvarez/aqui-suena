let apiAccessToken: string | null = null;

export function setApiAccessToken(token: string | null): void {
  const normalized = token?.trim() ?? "";

  apiAccessToken = normalized.length > 0 ? normalized : null;
}

function apiAuthHeaders(): Record<string, string> {
  return apiAccessToken === null ? {} : { authorization: `Bearer ${apiAccessToken}` };
}

// BASE_URL is the documented name for every client; the legacy *_API_URL names
// stay as fallbacks so existing deployments keep working.
export function resolveApiBaseUrl(): string {
  if (typeof process === "undefined" || !process.env) {
    return "";
  }

  const candidates = [
    process.env.NEXT_PUBLIC_API_BASE_URL,
    process.env.NEXT_PUBLIC_API_URL,
    process.env.EXPO_PUBLIC_API_BASE_URL,
    process.env.EXPO_PUBLIC_API_URL,
  ];

  for (const candidate of candidates) {
    if (candidate) return candidate;
  }

  return "";
}

async function httpError(response: Response): Promise<Error> {
  const fallback = `HTTP ${response.status}`;

  try {
    const json = (await response.json()) as {
      error?: { json?: { message?: unknown }; message?: unknown };
    };

    const message = json?.error?.json?.message ?? json?.error?.message;

    return new Error(
      typeof message === "string" && message.length > 0 ? `${fallback}: ${message}` : fallback,
    );
  } catch {
    return new Error(fallback);
  }
}

export async function trpcQuery(path: string, input: unknown, base: string): Promise<unknown> {
  const query = input === undefined ? "" : `?input=${encodeURIComponent(JSON.stringify(input))}`;

  const url = `${base}/trpc/${path}${query}`;

  const headers = apiAuthHeaders();

  const response =
    Object.keys(headers).length === 0 ? await fetch(url) : await fetch(url, { headers });

  if (!response.ok) {
    throw await httpError(response);
  }

  const json = (await response.json()) as { result?: { data?: unknown } };

  return json?.result?.data;
}

export async function trpcMutation(path: string, input: unknown, base: string): Promise<unknown> {
  const response = await fetch(`${base}/trpc/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...apiAuthHeaders() },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await httpError(response);
  }

  const json = (await response.json()) as { result?: { data?: unknown } };

  return json?.result?.data;
}
