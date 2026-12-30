import { ditherPath } from "@/lib/dither/mask";
import { getThresholdMap } from "@/lib/dither/matrices";
import type { DitherMatrix } from "@/lib/dither/matrices";
import { cssColor } from "@/lib/dither/tokens";
import type { DitherColor } from "@/lib/dither/tokens";

interface DitherPatternProps {
  /** The id to reference, as in `fill="url(#id)"`. */
  id: string;
  /** Share of cells inked, 0 to 1. */
  level: number;
  /** Threshold matrix. Default `"bayer4"`. */
  matrix?: DitherMatrix;
  /** Cell size in SVG user units (CSS pixels when the SVG is not scaled). Default 3. */
  cell?: number;
  /** Ink colour. Default `--dither-ink`. */
  color?: DitherColor;
  /** Colour behind the ink. Default: transparent. */
  background?: DitherColor;
}

/**
 * An SVG `<pattern>` filled with one dither level. Place it inside `<defs>`
 * and fill shapes with `url(#id)`. Colours accept CSS variables, so the
 * fill follows the theme.
 */
export const DitherPattern = ({
  id,
  level,
  matrix = "bayer4",
  cell = 3,
  color = "--dither-ink",
  background,
}: DitherPatternProps) => {
  const { size } = getThresholdMap(matrix);
  const tile = size * cell;
  return (
    <pattern
      id={id}
      width={tile}
      height={tile}
      patternUnits="userSpaceOnUse"
      shapeRendering="crispEdges"
    >
      {background === undefined ? null : (
        <rect
          width={tile}
          height={tile}
          style={{ fill: cssColor(background) }}
        />
      )}
      <path
        d={ditherPath(level, matrix)}
        transform={`scale(${cell})`}
        style={{ fill: cssColor(color) }}
      />
    </pattern>
  );
};
