const BULLET_PREFIX = /^\s*(?:[-*+]|•)\s+/u;
const BUSINESS_BULLET_PREFIX = /^\s*‣\s+/u;
const FEATURED_BULLET_PREFIX = /^\s*★\s+/u;
const ORDERED_PREFIX = /^\s*(\d{1,3})[.)]\s+/u;
const HEADING_PREFIX = /^\s*#{1,6}\s+/u;
const BLOCKQUOTE_PREFIX = /^\s*>{1,}\s?/u;
const CODE_FENCE_LINE = /^\s*```/u;
const INLINE_MARKER = /(?:^|\s)(?:[-*+]|•|‣|\d{1,3}[.)])\s+(?=\S)/gu;

type FormattedLineKind = "blank" | "bullet" | "ordered" | "text";

type FormattedLine = {
  readonly kind: FormattedLineKind;
  readonly text: string;
  readonly separateAfter?: boolean;
};

function stripInlineMarkdown(value: string): string {
  return value
    .replace(/\*\*([^*\n]+)\*\*/gu, "$1")
    .replace(/__([^_\n]+)__/gu, "$1")
    .replace(/\*([^*\n]+)\*/gu, "$1")
    .replace(/_([^_\n]+)_/gu, "$1")
    .replace(/`([^`\n]*)`/gu, "$1")
    .replace(/`+/gu, "");
}

function splitInlineList(line: string): string[] {
  const markers = [...line.matchAll(INLINE_MARKER)];

  if (markers.length < 2) {
    return [line];
  }

  const segments: string[] = [];
  let cursor = 0;

  for (const marker of markers) {
    const rawIndex = marker.index ?? 0;
    const markerStart = rawIndex + (marker[0].startsWith(" ") ? 1 : 0);
    const before = line.slice(cursor, markerStart).trim();

    if (before.length > 0) {
      segments.push(before);
    }

    cursor = markerStart;
  }

  const tail = line.slice(cursor).trim();

  if (tail.length > 0) {
    segments.push(tail);
  }

  return segments;
}

function formatSegment(segment: string): FormattedLine {
  if (HEADING_PREFIX.test(segment)) {
    const text = stripInlineMarkdown(segment.replace(HEADING_PREFIX, "")).trim();

    return text.length === 0
      ? { kind: "blank", text: "" }
      : { kind: "text", text, separateAfter: true };
  }

  const ordered = ORDERED_PREFIX.exec(segment);

  if (ordered !== null) {
    const text = stripInlineMarkdown(segment.replace(ORDERED_PREFIX, "")).trim();

    return { kind: "ordered", text: `${ordered[1]}. ${text}` };
  }

  if (FEATURED_BULLET_PREFIX.test(segment)) {
    const text = stripInlineMarkdown(segment.replace(FEATURED_BULLET_PREFIX, "")).trim();

    return { kind: "bullet", text: `★ ${text}` };
  }

  if (BUSINESS_BULLET_PREFIX.test(segment)) {
    const text = stripInlineMarkdown(segment.replace(BUSINESS_BULLET_PREFIX, "")).trim();

    return { kind: "bullet", text: `‣ ${text}` };
  }

  if (BULLET_PREFIX.test(segment)) {
    const text = stripInlineMarkdown(segment.replace(BULLET_PREFIX, "")).trim();

    return { kind: "bullet", text: `• ${text}` };
  }

  return { kind: "text", text: stripInlineMarkdown(segment).trim() };
}

function formatLine(rawLine: string): FormattedLine[] {
  const line = rawLine.trimEnd();

  if (line.trim().length === 0) {
    return [{ kind: "blank", text: "" }];
  }

  if (CODE_FENCE_LINE.test(line)) {
    return [];
  }

  const withoutQuote = line.replace(BLOCKQUOTE_PREFIX, "");

  if (FEATURED_BULLET_PREFIX.test(withoutQuote)) {
    return [formatSegment(withoutQuote)];
  }

  return splitInlineList(withoutQuote).map((segment) => formatSegment(segment));
}

function isListKind(kind: FormattedLineKind): boolean {
  return kind === "bullet" || kind === "ordered";
}

function rebuild(lines: readonly FormattedLine[]): string[] {
  const output: FormattedLine[] = [];
  let pendingSeparator = false;

  const pushBlank = (): void => {
    if (output.length > 0 && output.at(-1)?.kind !== "blank") {
      output.push({ kind: "blank", text: "" });
    }
  };

  for (const line of lines) {
    if (line.kind === "blank") {
      pendingSeparator = true;

      continue;
    }

    const last = output.at(-1);

    if (pendingSeparator) {
      const sameListKind = last !== undefined && isListKind(last.kind) && last.kind === line.kind;

      if (!sameListKind) {
        pushBlank();
      }
    }

    pendingSeparator = false;

    if (last !== undefined && last.kind !== "blank") {
      const lastIsList = isListKind(last.kind);
      const currentIsList = isListKind(line.kind);

      if (lastIsList && currentIsList && last.kind !== line.kind) {
        pushBlank();
      } else if (lastIsList !== currentIsList) {
        pushBlank();
      }
    }

    output.push({ kind: line.kind, text: line.text });

    if (line.separateAfter === true) {
      pendingSeparator = true;
    }
  }

  return output.map((line) => line.text);
}

export function formatSupportReply(reply: string): string {
  if (reply.trim().length === 0) {
    return "";
  }

  const lines = reply
    .replace(/\r\n?/gu, "\n")
    .split("\n")
    .flatMap((line) => formatLine(line));

  return rebuild(lines).join("\n").trim();
}
