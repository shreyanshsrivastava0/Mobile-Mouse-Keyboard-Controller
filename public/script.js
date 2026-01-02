const socket = io();

const touchpad = document.getElementById("touchpad");

let lastX, lastY;
let currentX, currentY;
let moved = false;

let lastTapTime = 0;
let lastTapX = 0;
let lastTapY = 0;

const DOUBLE_TAP_THRESHOLD = 300;
const TAP_DISTANCE_THRESHOLD = 30;
const MOVE_THRESHOLD = 2;

let isTwoFinger = false;
let lastAvgY = 0;

// Touch start
touchpad.addEventListener("touchstart", (e) => {
  if (e.touches.length === 2) {
    isTwoFinger = true;
    const y1 = e.touches[0].clientY;
    const y2 = e.touches[1].clientY;
    lastAvgY = (y1 + y2) / 2;
  } else if (e.touches.length === 1) {
    isTwoFinger = false;
    const touch = e.touches[0];
    lastX = currentX = touch.clientX;
    lastY = currentY = touch.clientY;
  }
});

// Touch move
touchpad.addEventListener("touchmove", (e) => {
  e.preventDefault();

  if (isTwoFinger && e.touches.length === 2) {
    // Two-finger scroll
    const y1 = e.touches[0].clientY;
    const y2 = e.touches[1].clientY;
    const avgY = (y1 + y2) / 2;

    const dy = avgY - lastAvgY;
    if (Math.abs(dy) > MOVE_THRESHOLD) {
      socket.emit("scroll", { dy: -dy }); // invert for natural scroll
    }

    lastAvgY = avgY;
    return; // skip normal move handling
  }

  if (e.touches.length === 1) {
    // Single finger move
    const touch = e.touches[0];
    currentX = touch.clientX;
    currentY = touch.clientY;
    moved = true;
  }
});

// Send move events in animation frame loop for smoothness
function emitLoop() {
  if (moved) {
    const dx = currentX - lastX;
    const dy = currentY - lastY;

    if (Math.abs(dx) >= MOVE_THRESHOLD || Math.abs(dy) >= MOVE_THRESHOLD) {
      socket.emit("touchpad", { dx, dy });
      lastX = currentX;
      lastY = currentY;
    }
    moved = false;
  }
  requestAnimationFrame(emitLoop);
}
requestAnimationFrame(emitLoop);

// Double tap to click
touchpad.addEventListener("touchend", (e) => {
  if (e.touches.length > 0) return; // only on finger up

  const currentTime = Date.now();
  const touch = e.changedTouches[0];
  const tapLength = currentTime - lastTapTime;

  const dx = touch.clientX - lastTapX;
  const dy = touch.clientY - lastTapY;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (tapLength < DOUBLE_TAP_THRESHOLD && distance < TAP_DISTANCE_THRESHOLD) {
    socket.emit("click");
  }

  lastTapTime = currentTime;
  lastTapX = touch.clientX;
  lastTapY = touch.clientY;
});

// Optional button and keyboard handlers 
document.getElementById("clickBtn").addEventListener("click", () => {
  socket.emit("click");
});

document.getElementById("keyboardInput").addEventListener("change", (e) => {
  socket.emit("keyboard", e.target.value);
  e.target.value = "";
});
