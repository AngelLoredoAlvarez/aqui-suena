import type { IconName, IconTone } from "@aqui-suena/ui/shared/icon-names";
import type { ReactNode } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useTheme } from "tamagui";

const shapes: Record<IconName, ReactNode> = {
  search: (
    <>
      <Circle cx={11} cy={11} r={7} />
      <Path d="M20 20l-4-4" />
    </>
  ),
  clock: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3 2" />
    </>
  ),
  sparkles: <Path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />,
  globe: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  mail: (
    <>
      <Rect x={3} y={5} width={18} height={14} rx={2} />
      <Path d="M3 7l9 6 9-6" />
    </>
  ),
  eye: (
    <>
      <Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
      <Circle cx={12} cy={12} r={3} />
    </>
  ),
  "eye-off": (
    <>
      <Path d="M3 3l18 18" />
      <Path d="M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a17.4 17.4 0 0 1-3.3 3.9M6.6 6.7C3.7 8.6 2 12 2 12s3.5 6 10 6a10.7 10.7 0 0 0 5.1-1.2" />
      <Path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  sun: (
    <>
      <Circle cx={12} cy={12} r={4} />
      <Path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />
    </>
  ),
  moon: <Path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />,
  menu: <Path d="M4 7h16M4 12h16M4 17h16" />,
  "chevron-down": <Path d="M6 9l6 6 6-6" />,
  "chevron-left": <Path d="M15 6l-6 6 6 6" />,
  "chevron-right": <Path d="M9 6l6 6-6 6" />,
  "arrow-right": <Path d="M5 12h14M13 6l6 6-6 6" />,
  store: (
    <Path d="M4 9l1-5h14l1 5M4 9v11h16V9M4 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 6 0 2.5 2.5 0 0 0 5 0M10 20v-6h4v6" />
  ),
  user: (
    <>
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  "log-out": (
    <>
      <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <Path d="M16 17l5-5-5-5" />
      <Path d="M21 12H9" />
    </>
  ),
  home: (
    <>
      <Path d="M3 10.5L12 3l9 7.5" />
      <Path d="M5 9.5V21h14V9.5" />
      <Path d="M9 21v-6h6v6" />
    </>
  ),
  check: <Path d="M5 12l5 5 9-10" />,
  x: <Path d="M6 6l12 12M18 6L6 18" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  minus: <Path d="M5 12h14" />,
  reset: (
    <>
      <Path d="M3 12a9 9 0 1 0 3-6.7" />
      <Path d="M3 4v5h5" />
    </>
  ),
  download: (
    <>
      <Path d="M12 3v12" />
      <Path d="M7 10l5 5 5-5" />
      <Path d="M5 21h14" />
    </>
  ),
  share: (
    <>
      <Circle cx={18} cy={5} r={3} />
      <Circle cx={6} cy={12} r={3} />
      <Circle cx={18} cy={19} r={3} />
      <Path d="M8.7 10.7l6.6-3.4M8.7 13.3l6.6 3.4" />
    </>
  ),
  image: (
    <>
      <Rect x={3} y={4} width={18} height={16} rx={3} />
      <Circle cx={9} cy={10} r={2} />
      <Path d="M21 16l-5-5-6 6" />
    </>
  ),
  camera: (
    <>
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <Circle cx={12} cy={13.5} r={3.2} />
    </>
  ),
  send: (
    <>
      <Path d="M22 2L11 13" />
      <Path d="M22 2l-7 20-4-9-9-4z" />
    </>
  ),
  flag: (
    <>
      <Path d="M5 21V4" />
      <Path d="M5 4h11l-2 4 2 4H5" />
    </>
  ),
  phone: (
    <Path d="M6 3h3l2 5-2 1a12 12 0 0 0 6 6l1-2 5 2v3a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z" />
  ),
  "message-circle": <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z" />,
  "map-pin": (
    <>
      <Path d="M12 21s7-5.5 7-11a7 7 0 0 0-14 0c0 5.5 7 11 7 11z" />
      <Circle cx={12} cy={10} r={2.5} />
    </>
  ),
  "alert-triangle": (
    <>
      <Path d="M12 3l9 16H3z" />
      <Path d="M12 9v5M12 17v.5" />
    </>
  ),
  navigation: <Path d="M12 3l7 18-7-5-7 5z" />,
  utensils: (
    <>
      <Path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10" />
      <Path d="M17 3v18M15 3c0 4 1 6 2 6s2-2 2-6" />
    </>
  ),
  "cup-soda": (
    <>
      <Path d="M6 8l1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8" />
      <Path d="M5 8h14" />
      <Path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0" />
      <Path d="M12 8l1-6h2" />
    </>
  ),
  wrench: (
    <Path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4 2.6-2.6z" />
  ),
  hammer: (
    <>
      <Path d="M14 4l6 6M17 7l-9 9" />
      <Path d="M8 16l-3 3a2 2 0 0 0 3 3l3-3" />
    </>
  ),
  monitor: (
    <>
      <Rect x={3} y={4} width={18} height={12} rx={2} />
      <Path d="M8 20h8M12 16v4" />
    </>
  ),
  shirt: <Path d="M8 3l-5 3 3 4 2-1v12h8V9l2 1 3-4-5-3a3 3 0 0 1-8 0z" />,
  briefcase: (
    <>
      <Rect x={3} y={7} width={18} height={13} rx={2} />
      <Path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />
    </>
  ),
  "more-horizontal": (
    <>
      <Circle cx={5} cy={12} r={1.5} />
      <Circle cx={12} cy={12} r={1.5} />
      <Circle cx={19} cy={12} r={1.5} />
    </>
  ),
  pencil: (
    <>
      <Path d="M4 20h4l10-10-4-4L4 16v4z" />
      <Path d="M13.5 6.5l4 4" />
    </>
  ),
  trash: (
    <>
      <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
    </>
  ),
  lock: (
    <>
      <Rect x={5} y={11} width={14} height={10} rx={2} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  mic: (
    <>
      <Rect x={9} y={3} width={6} height={11} rx={3} />
      <Path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
    </>
  ),
  play: <Path d="M8 5l11 7-11 7z" />,
  pause: <Path d="M8 5v14M16 5v14" />,
  info: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 11v6M12 7.5v.5" />
    </>
  ),
};

export function Icon({
  name,
  size = 20,
  tone = "text",
}: {
  name: IconName;
  size?: number;
  tone?: IconTone;
}) {
  const theme = useTheme();
  const value = (theme as Record<string, { val?: string } | undefined>)[tone]?.val;
  const color = value ?? theme.text?.val ?? "#000";

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {shapes[name]}
    </Svg>
  );
}
