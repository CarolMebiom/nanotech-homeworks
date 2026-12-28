// Pure game rules for level 02's combo-pool merge stages. No DOM, no canvas,
// no physics: phenomenon models live in js/physics/level02.js (team-owned).
// Every function here is exported pure so Vitest can test the game logic
// directly; the renderer and input layer (later PRs) stay thin around them.

// Merge product of two touching balls, or null when the pair does not bind.
// Order-independent: ("A","B") and ("B","A") both yield "AB", and same-type
// pairs ("UP","UP") work too. The bind table is stage config data.
export function mergeProduct(stage, typeA, typeB) {
  for (const m of stage.merges) {
    const forward = m.pair[0] === typeA && m.pair[1] === typeB;
    const backward = m.pair[0] === typeB && m.pair[1] === typeA;
    if (forward || backward) return m.product;
  }
  return null;
}

// Fresh goal progress: every goal product at 0.
export function createProgress(stage) {
  const progress = {};
  for (const key of Object.keys(stage.goal)) progress[key] = 0;
  return progress;
}

// Progress after a merge: increments the product's counter when the product
// is part of the stage goal. Returns a new object; the input is not mutated.
export function recordMerge(stage, progress, product) {
  const next = { ...progress };
  if (Object.prototype.hasOwnProperty.call(stage.goal, product)) {
    next[product] = (next[product] ?? 0) + 1;
  }
  return next;
}

// Stage won when every goal product reached its required count. A stage with
// an empty goal can never be won (config validation rejects that anyway).
export function stageWon(stage, progress) {
  const keys = Object.keys(stage.goal);
  return keys.length > 0 && keys.every((key) => (progress[key] ?? 0) >= stage.goal[key]);
}

// Stage failed when the shots run out before the goal is met.
export function stageFailed(stage, progress, shotsLeft) {
  return shotsLeft <= 0 && !stageWon(stage, progress);
}

// HUD goal line, e.g. "AB 1/2  CD 0/2" (goal products in config order).
export function formatGoal(stage, progress) {
  return Object.keys(stage.goal)
    .map((key) => `${key} ${progress[key] ?? 0}/${stage.goal[key]}`)
    .join("  ");
}
