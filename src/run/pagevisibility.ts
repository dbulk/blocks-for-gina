interface PageVisibilityOptions {
  onHide: () => void
  onShow: () => void
  signal: AbortSignal
}

/**
 * Reports the page going out of view and coming back. Mobile browsers often discard a page without
 * unloading it, so hiding is the last reliable chance to save. One hide can be reported twice.
 */
const watchPageVisibility = ({ onHide, onShow, signal }: PageVisibilityOptions): void => {
  window.addEventListener('pagehide', onHide, { signal });
  window.addEventListener('pageshow', onShow, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      onHide();
    } else {
      onShow();
    }
  }, { signal });
};

export default watchPageVisibility;
