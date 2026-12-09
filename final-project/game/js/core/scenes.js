// Scene manager: one .screen div per view in index.html; showScene(name)
// activates exactly that one and fires its optional onEnter hook.

const onEnterHooks = {};

export function registerOnEnter(name, fn) {
  onEnterHooks[name] = fn;
}

export function showScene(name) {
  document
    .querySelectorAll(".screen")
    .forEach((s) => s.classList.toggle("active", s.id === "screen-" + name));
  if (onEnterHooks[name]) onEnterHooks[name]();
}
