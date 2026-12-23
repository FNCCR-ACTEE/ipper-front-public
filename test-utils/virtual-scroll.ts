/** Émule le layout absent de jsdom pour tester une table `virtualize` : à installer/désinstaller dans chaque spec. */

const SCROLL_CONTAINER_CLASS = 'actee-data-table__scroll';
const DEFAULT_VIEWPORT_HEIGHT = 600;
const DEFAULT_CONTENT_HEIGHT = 100_000;

export const virtualScrollToCalls: ScrollToOptions[] = [];

function isScrollContainer(element: HTMLElement): boolean {
  return element.classList?.contains(SCROLL_CONTAINER_CLASS) === true;
}

export function installVirtualScrollViewport(
  options: { viewportHeight?: number; contentHeight?: number } = {},
): void {
  const viewportHeight = options.viewportHeight ?? DEFAULT_VIEWPORT_HEIGHT;
  const contentHeight = options.contentHeight ?? DEFAULT_CONTENT_HEIGHT;

  virtualScrollToCalls.length = 0;

  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return isScrollContainer(this) ? viewportHeight : 0;
    },
  });

  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return isScrollContainer(this) ? contentHeight : 0;
    },
  });

  Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
    configurable: true,
    writable: true,
    value: function (scrollToOptions: ScrollToOptions): void {
      virtualScrollToCalls.push(scrollToOptions);
    },
  });
}

export function uninstallVirtualScrollViewport(): void {
  const prototype = HTMLElement.prototype as unknown as Record<string, unknown>;
  delete prototype['clientHeight'];
  delete prototype['scrollHeight'];
  delete prototype['scrollTo'];
  virtualScrollToCalls.length = 0;
}

export function scrollVirtualViewportTo(container: HTMLElement, offset: number): void {
  Object.defineProperty(container, 'scrollTop', { configurable: true, value: offset });
  container.dispatchEvent(new Event('scroll'));
}
