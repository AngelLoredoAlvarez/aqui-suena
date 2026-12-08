export type SupportMessageParagraphBlock = {
  readonly kind: "paragraph";
  readonly text: string;
};

export type SupportMessageUnorderedListBlock = {
  readonly kind: "unordered-list";
  readonly items: readonly string[];
};

export type SupportMessageBusinessItem = {
  readonly name: string;
  readonly details: readonly string[];
};

export type SupportMessageBusinessListBlock = {
  readonly kind: "business-list";
  readonly items: readonly SupportMessageBusinessItem[];
};

export type SupportMessageOrderedListItem = {
  readonly marker: string;
  readonly text: string;
};

export type SupportMessageOrderedListBlock = {
  readonly kind: "ordered-list";
  readonly items: readonly SupportMessageOrderedListItem[];
};

export type SupportMessageBlock =
  | SupportMessageParagraphBlock
  | SupportMessageUnorderedListBlock
  | SupportMessageBusinessListBlock
  | SupportMessageOrderedListBlock;

const BULLET_LINE = /^•\s+(.*)$/u;
const BUSINESS_BULLET_LINE = /^‣\s+(.*)$/u;
const ORDERED_LINE = /^(\d{1,3})\.\s+(.*)$/u;

type MutableBusinessItem = {
  readonly name: string;
  readonly details: string[];
};

type MutableList =
  | { readonly kind: "unordered-list"; readonly items: string[] }
  | { readonly kind: "business-list"; readonly items: MutableBusinessItem[] }
  | { readonly kind: "ordered-list"; readonly items: SupportMessageOrderedListItem[] };

export function parseSupportMessageBlocks(text: string): readonly SupportMessageBlock[] {
  const blocks: SupportMessageBlock[] = [];
  let paragraph: string[] = [];
  let list: MutableList | null = null;

  const flushParagraph = (): void => {
    const value = paragraph.join(" ").trim();

    if (value.length > 0) {
      blocks.push({ kind: "paragraph", text: value });
    }

    paragraph = [];
  };

  const flushList = (): void => {
    if (list !== null) {
      blocks.push(list);
      list = null;
    }
  };

  for (const rawLine of text.replace(/\r\n?/gu, "\n").split("\n")) {
    const line = rawLine.trim();

    if (line.length === 0) {
      flushParagraph();
      flushList();

      continue;
    }

    const bullet = BULLET_LINE.exec(line);

    if (bullet !== null) {
      flushParagraph();

      if (list?.kind !== "unordered-list") {
        flushList();
        list = { kind: "unordered-list", items: [] };
      }

      list.items.push((bullet[1] ?? "").trim());

      continue;
    }

    const businessBullet = BUSINESS_BULLET_LINE.exec(line);

    if (businessBullet !== null) {
      flushParagraph();

      if (list?.kind !== "business-list") {
        flushList();
        list = { kind: "business-list", items: [] };
      }

      const [name = "", ...details] = (businessBullet[1] ?? "")
        .split(" | ")
        .map((part) => part.trim());

      list.items.push({ name, details });

      continue;
    }

    const ordered = ORDERED_LINE.exec(line);

    if (ordered !== null) {
      flushParagraph();

      if (list?.kind !== "ordered-list") {
        flushList();
        list = { kind: "ordered-list", items: [] };
      }

      list.items.push({ marker: `${ordered[1] ?? ""}.`, text: (ordered[2] ?? "").trim() });

      continue;
    }

    flushList();
    paragraph.push(line);
  }

  flushParagraph();
  flushList();

  return blocks;
}
