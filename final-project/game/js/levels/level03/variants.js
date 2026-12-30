// Canonical final-path ids. Mission Select passes one of these in the level
// context; no URL flag or hidden version switch is involved.
export const DEFAULT_VARIANT = "03A";
export const KNOWN_VARIANTS = ["03A", "03B"];

// Pure: unknown/missing selections fall back to the GaN path (03A).
export function parseVariant(value) {
  return KNOWN_VARIANTS.includes(value) ? value : DEFAULT_VARIANT;
}
