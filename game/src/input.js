// Keyboard and mouse, read as actions the loop consumes once. Arrow keys or WASD drive,
// Space is the handbrake (drift), P or Escape pauses, Enter/Space/click confirms.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let steerKeys = 0;

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'Enter') actions |= ACTION_CONFIRM;
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') actions |= ACTION_PAUSE;
  }
  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function onPointer(event) {
    actions |= ACTION_CONFIRM;
    canvas.focus();
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    /** The driving input right now: throttle, steer, brake, drift. */
    drive() {
      const up = keys.has('arrowup') || keys.has('w');
      const down = keys.has('arrowdown') || keys.has('s');
      const left = keys.has('arrowleft') || keys.has('a');
      const right = keys.has('arrowright') || keys.has('d');
      const drift = keys.has(' ');
      return {
        throttle: up ? 1 : 0,
        steer: (left ? -1 : 0) + (right ? 1 : 0),
        brake: down,
        drift,
      };
    },
    /** Actions since the last read, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Is any of these keys held (for menus: 1/2/3 pick a track, R restarts)? */
    held(key) {
      return keys.has(key);
    },
  };
}
