interface PageVisibilityOptions {
  onHide: () => void
  signal: AbortSignal
}

/**
 * Reports the page going out of view. Mobile browsers often discard a page without
 * unloading it, so hiding is the last reliable chance to save. One hide can be reported twice.
 */
const watchPageVisibility = ({ onHide, signal }: PageVisibilityOptions): void => {
  window.addEventListener('pagehide', onHide, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      onHide();
    }
  }, { signal });
};

export default watchPageVisibility;
