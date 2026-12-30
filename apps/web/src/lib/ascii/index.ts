export {
  BOX,
  BRAILLE_DOT_BITS,
  CHARSETS,
  EIGHTHS_RIGHT,
  EIGHTHS_UP,
  SPINNERS,
  brailleChar,
  eighthsBar,
  rampChar,
} from "@/lib/ascii/charsets";
export type { BoxStyle, SpinnerName } from "@/lib/ascii/charsets";

export { MOTION, SERIES_COLORS, cssColor } from "@/lib/ascii/tokens";
export type { AsciiColor } from "@/lib/ascii/tokens";

export { useFrameLoop, usePrefersReducedMotion } from "@/lib/ascii/motion";
