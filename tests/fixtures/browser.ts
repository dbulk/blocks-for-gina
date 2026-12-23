// What jsdom lacks and the start screen needs, before each test file
if (typeof window !== 'undefined') {
  Object.assign(globalThis, {
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    ResizeObserver: class { observe (): void {} disconnect (): void {} }
  });
  HTMLCanvasElement.prototype.getContext = () => null;
}

export {};
