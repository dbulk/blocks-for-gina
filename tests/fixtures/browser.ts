// What jsdom lacks and the start and pause screens need, before each test file
if (typeof window !== 'undefined') {
  Object.assign(globalThis, {
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    ResizeObserver: class { observe (): void {} disconnect (): void {} }
  });
  HTMLCanvasElement.prototype.getContext = () => null;
  HTMLDialogElement.prototype.show = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
}

export {};
