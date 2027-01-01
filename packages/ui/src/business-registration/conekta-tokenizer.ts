export type ConektaCardTokenInput = {
  readonly number: string;
  readonly name: string;
  readonly expMonth: string;
  readonly expYear: string;
  readonly cvc: string;
};

export async function tokenizeConektaCard({
  card,
  publicKey,
  fetchImpl = fetch,
}: {
  readonly card: ConektaCardTokenInput;
  readonly publicKey: string | undefined;
  readonly fetchImpl?: typeof fetch;
}): Promise<string> {
  const key = publicKey?.trim() ?? "";

  if (key.length === 0) {
    throw new Error("Conekta public key is not configured");
  }

  const response = await fetchImpl("https://api.conekta.io/tokens", {
    method: "POST",
    headers: {
      Accept: "application/vnd.conekta-v2.3.0+json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      type: "card",
      card: {
        number: card.number,
        name: card.name,
        exp_month: card.expMonth,
        exp_year: card.expYear,
        cvc: card.cvc,
      },
    }),
  });

  if (!response.ok) {
    throw new Error("Card tokenization failed");
  }

  const payload = (await response.json()) as { id?: unknown };

  if (typeof payload.id !== "string" || payload.id.length === 0) {
    throw new Error("Malformed card token response");
  }

  return payload.id;
}
