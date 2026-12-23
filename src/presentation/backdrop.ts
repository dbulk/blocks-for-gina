import { Scene } from '@/presentation/scene';

const COLORS = ['#007B7F', '#FF6F61', '#4F86F7', '#B6D94C', '#8368F2']; // the first five of the game's own
const STILL = 9; // seconds in, with the blocks piled up
const ACROSS = 9; // blocks along the shorter side
const FALL = 1.1; // seconds from the top to the bottom
const FILLING = 7; // seconds for them all to come down
const CYCLE = 14; // seconds until they start over
const FADE = 1.2;
const FAINT = 0.55; // opacity

/** A number from 0 to 1 that's always the same for an id */
function chance (id: number): number {
  const value = Math.sin(id * 127.1 + 7) * 43758.5;
  return value - Math.floor(value);
}

/** Blocks falling into piles behind the start screen */
export function makeBlocks (): Scene {
  return new Scene(STILL, (context, width, height, time) => {
    context.fillStyle = '#16202b';
    context.fillRect(0, 0, width, height);
    const round = Math.floor(time / CYCLE);
    const now = time % CYCLE;
    const columns = Math.ceil(width / (Math.min(width, height) / ACROSS));
    const size = width / columns;
    const tallest = Math.ceil(height / size * 0.62);
    context.globalAlpha = FAINT * Math.min(1, (CYCLE - now) / FADE);

    for (let column = 0; column < columns; column++) {
      const id = round * 997 + column * 31;
      const count = 2 + Math.floor(chance(id) * (tallest - 1));
      for (let level = 0; level < count; level++) {
        // Lower ones first
        const start = (level + chance(id + level + 1) * 0.8) / tallest * (FILLING - FALL);
        const fallen = Math.min(1, Math.max(0, (now - start) / FALL)) ** 2;
        if (fallen > 0) {
          const rest = height - (level + 1) * size;
          drawBlock(context, column * size, -size + (rest + size) * fallen, size, COLORS[Math.floor(chance(id + level * 7 + 3) * COLORS.length)]);
        }
      }
    }
  });
}

function drawBlock (context: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(x + 1, y + 1, size - 2, size - 2, size * 0.1);
  context.fill();
  const light = context.createLinearGradient(x, y, x + size, y + size);
  light.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
  light.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
  context.fillStyle = light;
  context.fill();
}
