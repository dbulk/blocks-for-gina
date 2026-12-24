import type { HudMetric } from '@/core/hudmetric';

interface MetricNodes {
  card: HTMLDivElement
  label: HTMLSpanElement
  value: HTMLSpanElement
  delta: HTMLSpanElement
}

class HudView {
  readonly div: HTMLDivElement;
  private readonly nodesByKey: Map<string, MetricNodes> = new Map<string, MetricNodes>();
  private renderedSignature: string = '';

  constructor () {
    this.div = document.createElement('div');
    this.div.className = 'hud';
    this.div.style.display = 'grid';
    this.div.style.gridTemplateColumns = 'repeat(auto-fit, minmax(calc(88 * var(--px)), 1fr))';
    this.div.style.gap = 'calc(6 * var(--px))';
    this.div.style.marginBottom = 'calc(6 * var(--px))';
  }

  setVisibility (onoff: boolean): void {
    this.div.style.display = onoff ? 'grid' : 'none';
  }

  render (metrics: HudMetric[]): void {
    // called every frame, but metrics change far less often
    const signature = JSON.stringify(metrics);
    if (signature === this.renderedSignature) {
      return;
    }
    this.renderedSignature = signature;

    const visibleMetrics = metrics
      .filter((metric) => metric.visible)
      .sort((a, b) => a.order - b.order);

    const visibleKeys = new Set(visibleMetrics.map((metric) => metric.key));
    for (const [key, nodes] of this.nodesByKey) {
      if (!visibleKeys.has(key)) {
        nodes.card.remove();
        this.nodesByKey.delete(key);
      }
    }

    for (const metric of visibleMetrics) {
      let nodes = this.nodesByKey.get(metric.key);
      if (nodes === undefined) {
        nodes = this.createMetricCard();
        this.nodesByKey.set(metric.key, nodes);
      }

      nodes.label.textContent = metric.label;
      nodes.value.textContent = metric.value;
      nodes.delta.textContent = metric.delta ?? '\u00A0';
      nodes.delta.style.visibility = metric.delta === undefined ? 'hidden' : 'visible';

      const tone = metric.tone ?? 'default';
      nodes.value.style.color = tone === 'accent' ? '#0089b3' : tone === 'warning' ? '#e8a020' : '#fff';
      nodes.delta.style.color = tone === 'accent' ? '#0089b3' : tone === 'warning' ? '#e8a020' : '#ccc';

      this.div.appendChild(nodes.card);
    }
  }

  private createMetricCard (): MetricNodes {
    const card = document.createElement('div');
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.gap = '2px';
    card.style.padding = 'calc(6 * var(--px)) calc(8 * var(--px))';
    card.style.border = '1px solid #0089b3';
    card.style.borderRadius = 'calc(8 * var(--px))';

    const label = document.createElement('span');
    label.style.color = '#d5f4ff';
    label.style.fontSize = 'calc(11 * var(--px))';
    label.style.lineHeight = '1.2';
    label.style.userSelect = 'none';

    const value = document.createElement('span');
    value.style.color = '#fff';
    value.style.fontSize = 'clamp(calc(18 * var(--px)), 4.6cqw, calc(24 * var(--px)))';
    value.style.lineHeight = '1.1';
    value.style.userSelect = 'none';

    const delta = document.createElement('span');
    delta.style.color = '#ccc';
    delta.style.fontSize = 'calc(11 * var(--px))';
    delta.style.lineHeight = '1.2';
    delta.style.minHeight = 'calc(13 * var(--px))';
    delta.style.userSelect = 'none';

    card.appendChild(label);
    card.appendChild(value);
    card.appendChild(delta);

    return { card, label, value, delta };
  }
}

export default HudView;
