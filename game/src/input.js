/**
 * input.js — keyboard and mouse, read once per frame.
 *
 * WASD and the arrow keys move, Shift runs, E mounts the cart or uses what
 * is near, M opens the map, and the mouse sets beacons on the map and
 * presses the title screen's button. Keys are tracked as a live set, so a
 * key held across frames keeps working and a key released mid-frame stops.
 * The module also remembers edge presses (E and M) so one tap is one action.
 */
export function makeInput() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    run: false,
    /** Edge-triggered: true for exactly the frame the key went down. */
    usePressed: false,
    mapPressed: false,
    mutePressed: false,
    /** The mouse position inside the game canvas, in canvas pixels. */
    mouseX: 0,
    mouseY: 0,
    mouseClicked: false,
    _keys: new Set(),
  };
}

const KEYMAP = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};

/** Attach the listeners; call once at boot. */
export function bindInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      input._keys.add(event.code);
      event.preventDefault();
    }
    if (event.code === 'KeyE' && !event.repeat) input.usePressed = true;
    if (event.code === 'KeyM' && !event.repeat) input.mapPressed = true;
    if (event.code === 'KeyN' && !event.repeat) input.mutePressed = true;
    if (event.code === 'Escape' && !event.repeat) input.mapPressed = true;
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input._keys.delete(event.code);
      const stillHeld = [...input._keys].some((code) => KEYMAP[code] === field);
      input[field] = stillHeld;
    }
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseClicked = true;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = input.run = false;
    input._keys.clear();
  });
}

/** Clear the edge-triggered presses after the frame has read them. */
export function endFrameInput(input) {
  input.usePressed = false;
  input.mapPressed = false;
  input.mutePressed = false;
  input.mouseClicked = false;
}

/**
 * Drive the wayfarer from a scripted key set (used by the screenshot
 * staging and by the playtest): set the four directions and run directly.
 */
export function setScriptedInput(input, keys) {
  input.left = !!keys.left;
  input.right = !!keys.right;
  input.up = !!keys.up;
  input.down = !!keys.down;
  input.run = !!keys.run;
}
