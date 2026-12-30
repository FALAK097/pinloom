import type { CSSProperties } from "react";

import { getThresholdMap } from "@/lib/dither/matrices";
import type { DitherMatrix } from "@/lib/dither/matrices";

/**
 * Static dithers without a canvas: pure helpers that render on the server.
 * `level` is the share of cells inked, from 0 (none) to 1 (all).
 */

const pathCache = new Map<string, string>();

/**
 * One SVG path covering the inked cells of one matrix tile, in cell units.
 * Runs of neighbouring cells in a row merge into one rectangle.
 */
export const ditherPath = (level: number, matrix: DitherMatrix = "bayer4") => {
  const key = `${matrix}:${level}`;
  const cached = pathCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const { size, thresholds } = getThresholdMap(matrix);
  let path = "";
  for (let y = 0; y < size; y += 1) {
    let start = -1;
    for (let x = 0; x <= size; x += 1) {
      const inked = x < size && level > (thresholds[y * size + x] ?? 1);
      if (inked && start === -1) {
        start = x;
      } else if (!inked && start !== -1) {
        path += `M${start} ${y}h${x - start}v1h${start - x}z`;
        start = -1;
      }
    }
  }
  pathCache.set(key, path);
  return path;
};

interface DitherMaskOptions {
  matrix?: DitherMatrix;
  cell?: number;
}

const ditherMask = (
  level: number,
  { matrix = "bayer4", cell }: DitherMaskOptions = {}
) => {
  const { size } = getThresholdMap(matrix);
  const dimensions =
    cell === undefined ? "" : ` width="${size * cell}" height="${size * cell}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"${dimensions} shape-rendering="crispEdges"><path d="${ditherPath(level, matrix)}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

interface DitherMaskStyleOptions {
  matrix?: DitherMatrix;
  cell?: number | string;
}

export const ditherMaskStyle = (
  level: number,
  {
    matrix = "bayer4",
    cell = "var(--dither-cell)",
  }: DitherMaskStyleOptions = {}
): CSSProperties => {
  const { size } = getThresholdMap(matrix);
  const image = ditherMask(level, { matrix });
  const tile =
    typeof cell === "number" ? `${size * cell}px` : `calc(${cell} * ${size})`;
  return {
    WebkitMaskImage: image,
    WebkitMaskRepeat: "repeat",
    WebkitMaskSize: tile,
    maskImage: image,
    maskRepeat: "repeat",
    maskSize: tile,
  };
};
