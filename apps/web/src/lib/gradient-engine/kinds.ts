import type { GradientKindDefinition } from "./kind";
import { grain } from "./shaders/grain";
import { mesh } from "./shaders/mesh";
import { radialGlow } from "./shaders/radial-glow";
import type { GradientKind, GradientParams } from "./types";

const registry = new Map<string, GradientKindDefinition>();

for (const definition of [mesh, grain, radialGlow]) {
  registry.set(definition.name, definition);
}

/** The kind's definition, or mesh when the name is unknown. */
export function getKind(kind: GradientKind): GradientKindDefinition {
  return registry.get(kind) ?? mesh;
}

/** Full params tuned for a kind. */
export function kindDefaults(kind: GradientKind): GradientParams {
  const definition = getKind(kind);
  return { ...definition.defaults, kind: definition.name };
}
