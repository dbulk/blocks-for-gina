// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import onHostVolume from '@/bootstrap/host';

const receive = (source: unknown, data: unknown, origin = window.location.origin): void => {
  const event = new MessageEvent('message', { data, origin });
  Object.defineProperty(event, 'source', { value: source });
  window.dispatchEvent(event);
};

describe('onHostVolume', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('asks for nothing when the game has the page to itself', () => {
    const postMessage = vi.spyOn(window, 'postMessage');
    onHostVolume(vi.fn());
    expect(postMessage).not.toHaveBeenCalled();
  });

  it('takes its volume only from the page around it', () => {
    const parent = { postMessage: vi.fn() };
    vi.spyOn(window, 'parent', 'get').mockReturnValue(parent as unknown as Window);
    const setVolume = vi.fn();
    onHostVolume(setVolume);
    expect(parent.postMessage).toHaveBeenCalledWith({ type: 'game:uses', services: ['volume'] }, '*');

    receive(parent, { type: 'site:volume', volume: 0.5 });
    receive(parent, { type: 'site:volume', volume: 7 });
    receive({}, { type: 'site:volume', volume: 0.1 });
    receive(parent, { type: 'site:volume', volume: 0.1 }, 'https://elsewhere');
    receive(parent, { type: 'site:volume', volume: 'loud' });
    receive(parent, null);
    expect(setVolume.mock.calls).toEqual([[0.5], [1]]);
  });
});
