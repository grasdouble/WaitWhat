// An embedded Viewer is sandboxed. Report its content height without sharing its origin.
if (window.parent !== window && new URLSearchParams(location.search).has('waitwhat-inline')) {
  document.documentElement.setAttribute('data-waitwhat-inline', '');
  document.addEventListener('DOMContentLoaded', () => {
    const content = document.querySelector('.container');
    let lastHeight = 0;
    function reportHeight() {
      const bottomPadding = parseFloat(getComputedStyle(document.body).paddingBottom);
      const height = Math.ceil(content.getBoundingClientRect().bottom + scrollY + bottomPadding);
      if (height > 0 && height !== lastHeight) {
        lastHeight = height;
        window.parent.postMessage({ type: 'waitwhat:archify-height', height }, '*');
      }
    }
    const observer = new ResizeObserver(reportHeight);
    observer.observe(document.body);
    observer.observe(content);
    reportHeight();
  }, { once: true });
}
