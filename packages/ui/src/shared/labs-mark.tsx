import {
  type LabsMarkPalette,
  splashLabsMarkPalette,
} from "@aqui-suena/ui/shared/labs-mark-palette";

export type LabsMarkProps = {
  readonly markSize?: number;
  readonly wordmarkSize?: number;
  readonly label?: string;
  readonly palette?: LabsMarkPalette;
};

export function LabsMark({
  markSize = 42,
  wordmarkSize = 17,
  label,
  palette = splashLabsMarkPalette,
}: LabsMarkProps) {
  const content = (
    <>
      <svg
        viewBox="-4 -10 72 72"
        aria-hidden="true"
        focusable="false"
        style={{ width: markSize, height: markSize }}
      >
        <g className="boot-splash__code">
          <path
            d="M24 6h16M26 6v20L10 54q-2 5 3 5h38q5 0 3-5L38 26V6"
            fill="none"
            stroke={palette.ink}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4"
          />
          <path
            d="M27 40l-8 8 8 8M37 40l8 8-8 8M34 39l-4 18"
            fill="none"
            stroke={palette.accent}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3.5"
          />
        </g>
        <g
          className="boot-splash__bits"
          fill="none"
          stroke={palette.accent}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
        >
          <path d="M32.2 -8.5l1.6-1.1v5.2" />
          <ellipse cx="30.5" cy="-1" rx="1.5" ry="2.2" />
          <ellipse cx="33.5" cy="12.2" rx="1.5" ry="2.2" />
          <path d="M29.2 16.3l1.6-1.1v5.2" />
          <ellipse cx="33.5" cy="23.4" rx="1.5" ry="2.2" />
          <path d="M29.2 27.5l1.6-1.1v5.2" />
          <ellipse cx="33.5" cy="34.6" rx="1.5" ry="2.2" />
        </g>
      </svg>
      <span className="boot-splash__wordmark" style={{ fontSize: wordmarkSize }}>
        <strong style={{ color: palette.ink }}>17</strong>
        <span style={{ color: palette.wordmark }}>Labs</span>
        <i
          className="boot-splash__cursor"
          aria-hidden="true"
          style={{ backgroundColor: palette.cursor }}
        />
      </span>
    </>
  );

  if (label !== undefined) {
    return (
      <span className="boot-splash__by-mark" role="img" aria-label={label}>
        {content}
      </span>
    );
  }

  return (
    <span className="boot-splash__by-mark" aria-hidden="true">
      {content}
    </span>
  );
}
