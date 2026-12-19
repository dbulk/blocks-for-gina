// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import HudView from '@/presentation/scoredisplay';

describe('HudView', () => {
  it('touches the DOM only when a metric changes', () => {
    const view = new HudView();
    const metric = { key: 'score', label: 'Score', value: '0', order: 1, visible: true };
    view.render([metric]);
    const append = vi.spyOn(view.div, 'appendChild');

    view.render([{ ...metric }]);
    expect(append).not.toHaveBeenCalled();

    view.render([{ ...metric, value: '20' }]);
    expect(append).toHaveBeenCalledOnce();
    expect(view.div.textContent).toContain('20');
  });
});
