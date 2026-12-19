import { describe, expect, it } from 'vitest';
import UndoHistory from '@/core/undohistory';

describe('UndoHistory', () => {
  it('walks back and forth and drops redo after a new action', () => {
    const history = new UndoHistory<string>();
    history.record('a');
    history.record('b');
    expect(history.undo('c')).toBe('b');
    expect(history.undo('b')).toBe('a');
    expect(history.undo('a')).toBeUndefined();
    expect(history.redo('a')).toBe('b');
    expect(history.canRedo).toBe(true);
    history.record('b');
    expect(history.canRedo).toBe(false);
    history.clear();
    expect(history.canUndo).toBe(false);
  });
});
