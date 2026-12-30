export { getThresholdMap, isInked } from "@/lib/dither/matrices";
export type { DitherMatrix } from "@/lib/dither/matrices";

export { cssColor, DEFAULT_PALETTE } from "@/lib/dither/tokens";
export type { DitherColor, DitherPalette, Rgba } from "@/lib/dither/tokens";

export { bloomFilter, bloomStyle } from "@/lib/dither/style";
export type { Bloom, FillVariant } from "@/lib/dither/style";

export { readDitherCell, useDitherColors } from "@/lib/dither/color";

export { useFrameLoop } from "@/lib/dither/motion";

export { DitherShader } from "@/lib/dither/shader";
export type { DitherShaderProps } from "@/lib/dither/shader";

export { FillPattern } from "@/lib/dither/fill";

export { DitherPattern } from "@/lib/dither/pattern";
export { ditherMaskStyle } from "@/lib/dither/mask";
