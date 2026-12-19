/** Undo and redo stacks. Callers pass the current state so it can be returned to. */
class UndoHistory<T> {
  private undoStack: T[] = [];
  private redoStack: T[] = [];

  get canUndo (): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo (): boolean {
    return this.redoStack.length > 0;
  }

  /** Records the state before a new action, which makes any undone actions unreachable. */
  record (before: T): void {
    this.undoStack.push(before);
    this.redoStack = [];
  }

  undo (current: T): T | undefined {
    return this.step(this.undoStack, this.redoStack, current);
  }

  redo (current: T): T | undefined {
    return this.step(this.redoStack, this.undoStack, current);
  }

  clear (): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  private step (from: T[], to: T[], current: T): T | undefined {
    const state = from.pop();
    if (state !== undefined) {
      to.push(current);
    }
    return state;
  }
}

export default UndoHistory;
