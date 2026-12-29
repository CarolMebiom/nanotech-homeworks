// Level 03 version flag: mission 03 has two planned versions, chosen with the
// ?level3=v1|v2 URL query parameter. The container (index.js) reads it each
// time the level mounts, so switching versions needs no code edit. Missing or
// unknown values fall back to "v1". Pure and unit-tested.
export const VERSION_PARAM = "level3";
export const DEFAULT_VERSION = "v1";
export const KNOWN_VERSIONS = ["v1", "v2"];

// Pure: parse the flag out of a URL search string ("?level3=v2" -> "v2").
// Matching is case-sensitive; anything unrecognized returns DEFAULT_VERSION.
export function parseVersion(search) {
  const value = new URLSearchParams(search ?? "").get(VERSION_PARAM);
  return KNOWN_VERSIONS.includes(value) ? value : DEFAULT_VERSION;
}
