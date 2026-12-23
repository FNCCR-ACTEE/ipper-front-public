/** Utility class for managing keyboard focus within a container element. */
export class FocusHelper {
  constructor(public container: HTMLElement) {}

  /** All focusable items of the container element, queried live from the DOM. */
  public get focusableItems(): HTMLElement[] {
    return this._getFocusableItems();
  }

  /** Moves focus to the first focusable element in the container. */
  public focusFirst(): void {
    const first = this.focusableItems.find(
      (el) => el.getAttribute('aria-hidden') === null,
    ); // ignore focus trap
    first?.focus();
  }

  /** Moves focus to the last focusable element in the container. */
  public focusLast(): void {
    const last = this.focusableItems
      .reverse()
      .find((el) => el.getAttribute('aria-hidden') === null); // ignore focus trap
    last?.focus();
  }

  /** Moves focus to the currently selected or active element, falling back to the first focusable item. */
  public focusCurrent(): void {
    const { focusableItems } = this;
    const current = focusableItems.find(
      (el) =>
        (el.getAttribute('aria-selected') !== null &&
          el.getAttribute('aria-selected') !== 'false') ||
        (el.getAttribute('aria-current') !== null &&
          el.getAttribute('aria-current') !== 'false'),
    );
    if (current) {
      current.focus();
    } else {
      this.focusFirst();
    }
  }

  /** Moves focus to the next focusable element, wrapping around to the first. */
  public focusNext(): void {
    const currentIndex = this.getFocusedItemIndex();
    if (currentIndex === -1) return;

    const { focusableItems } = this;
    focusableItems.at((currentIndex + 1) % focusableItems.length)?.focus();
  }

  /** Moves focus to the previous focusable element, wrapping around to the last. */
  public focusPrevious(): void {
    const currentIndex = this.getFocusedItemIndex();
    if (currentIndex === -1) return;

    const { focusableItems } = this;
    focusableItems.at((currentIndex - 1) % focusableItems.length)?.focus();
  }

  /** Returns the index of the currently focused element within the focusable items list, or -1 if none. */
  public getFocusedItemIndex(): number {
    const current = this.getFocusedItem();
    if (!current) return -1;

    return this.focusableItems.indexOf(current);
  }

  /** Returns the currently focused element within the container, or null if none. */
  public getFocusedItem(): HTMLElement | null {
    return this.container.querySelector(':focus, :focus-visible');
  }

  /** Returns all focusable elements within the given container. */
  private _getFocusableItems(): HTMLElement[] {
    const selector =
      'input:not([disabled]), button:not([disabled]), a[href]:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])';
    return Array.from(this.container.querySelectorAll<HTMLElement>(selector)).filter(
      (el) =>
        el.tabIndex !== -1 &&
        (el.getAttribute('disabled') === null || el.getAttribute('disabled') === 'false'),
    );
  }
}
