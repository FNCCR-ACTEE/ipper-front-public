import { FocusHelper } from '@shared/tools/focus-helper.utils';

describe('FocusHelper', () => {
  let container: HTMLElement;

  function createButton(
    id: string,
    attrs: Record<string, string> = {},
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    for (const [key, value] of Object.entries(attrs)) {
      btn.setAttribute(key, value);
    }
    return btn;
  }

  function createInput(id: string, attrs: Record<string, string> = {}): HTMLInputElement {
    const input = document.createElement('input');
    input.id = id;
    for (const [key, value] of Object.entries(attrs)) {
      input.setAttribute(key, value);
    }
    return input;
  }

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  describe('constructor', () => {
    it('should initialize focusableItems from existing container children', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      container.append(btn1, btn2);

      const helper = new FocusHelper(container);

      expect(helper.focusableItems).toContain(btn1);
      expect(helper.focusableItems).toContain(btn2);
    });

    it('should initialize with an empty list when container has no focusable children', () => {
      const helper = new FocusHelper(container);
      expect(helper.focusableItems.length).toBe(0);
    });

    it('should update focusableItems when a child is added', async () => {
      const helper = new FocusHelper(container);
      expect(helper.focusableItems.length).toBe(0);

      const btn = createButton('dynamic-btn');
      container.appendChild(btn);

      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(helper.focusableItems).toContain(btn);
    });

    it('should update focusableItems when a child is removed', async () => {
      const btn = createButton('removable-btn');
      container.appendChild(btn);

      const helper = new FocusHelper(container);
      expect(helper.focusableItems).toContain(btn);

      container.removeChild(btn);
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(helper.focusableItems).not.toContain(btn);
    });
  });

  describe('focusableItems', () => {
    it('should include button elements', () => {
      const btn = createButton('btn');
      container.appendChild(btn);

      expect(new FocusHelper(container).focusableItems).toContain(btn);
    });

    it('should include input elements', () => {
      const input = createInput('input');
      container.appendChild(input);

      expect(new FocusHelper(container).focusableItems).toContain(input);
    });

    it('should include elements with tabindex >= 0', () => {
      const div = document.createElement('div');
      div.setAttribute('tabindex', '0');
      container.appendChild(div);

      expect(new FocusHelper(container).focusableItems).toContain(div);
    });

    it('should exclude disabled buttons', () => {
      const btn = createButton('disabled-btn', { disabled: '' });
      container.appendChild(btn);

      expect(new FocusHelper(container).focusableItems).not.toContain(btn);
    });

    it('should exclude disabled inputs', () => {
      const input = createInput('disabled-input', { disabled: '' });
      container.appendChild(input);

      expect(new FocusHelper(container).focusableItems).not.toContain(input);
    });

    it('should exclude elements with tabindex="-1"', () => {
      const div = document.createElement('div');
      div.setAttribute('tabindex', '-1');
      container.appendChild(div);

      expect(new FocusHelper(container).focusableItems).not.toContain(div);
    });
  });

  describe('focusFirst', () => {
    it('should focus the first focusable element', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);

      vi.spyOn(btn1, 'focus').mockImplementation(() => undefined);
      helper.focusFirst();

      expect(btn1.focus).toHaveBeenCalled();
    });

    it('should skip elements with aria-hidden', () => {
      const hiddenBtn = createButton('hidden', { 'aria-hidden': 'true' });
      const visibleBtn = createButton('visible');
      container.append(hiddenBtn, visibleBtn);
      const helper = new FocusHelper(container);

      vi.spyOn(visibleBtn, 'focus').mockImplementation(() => undefined);
      helper.focusFirst();

      expect(visibleBtn.focus).toHaveBeenCalled();
    });

    it('should not throw when container has no focusable items', () => {
      const helper = new FocusHelper(container);
      expect(() => helper.focusFirst()).not.toThrow();
    });
  });

  describe('focusLast', () => {
    it('should focus the last focusable element', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      const btn3 = createButton('btn3');
      container.append(btn1, btn2, btn3);
      const helper = new FocusHelper(container);

      vi.spyOn(btn3, 'focus').mockImplementation(() => undefined);
      helper.focusLast();

      expect(btn3.focus).toHaveBeenCalled();
    });

    it('should skip elements with aria-hidden', () => {
      const visibleBtn = createButton('visible');
      const hiddenBtn = createButton('hidden', { 'aria-hidden': 'true' });
      container.append(visibleBtn, hiddenBtn);
      const helper = new FocusHelper(container);

      vi.spyOn(visibleBtn, 'focus').mockImplementation(() => undefined);
      helper.focusLast();

      expect(visibleBtn.focus).toHaveBeenCalled();
    });

    it('should not throw when container has no focusable items', () => {
      const helper = new FocusHelper(container);
      expect(() => helper.focusLast()).not.toThrow();
    });
  });

  describe('focusCurrent', () => {
    it('should focus the element with aria-selected="true"', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2', { 'aria-selected': 'true' });
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);

      vi.spyOn(btn2, 'focus').mockImplementation(() => undefined);
      helper.focusCurrent();

      expect(btn2.focus).toHaveBeenCalled();
    });

    it('should focus the element with aria-current set to a truthy value', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2', { 'aria-current': 'page' });
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);

      vi.spyOn(btn2, 'focus').mockImplementation(() => undefined);
      helper.focusCurrent();

      expect(btn2.focus).toHaveBeenCalled();
    });

    it('should not focus an element with aria-selected="false"', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2', { 'aria-selected': 'false' });
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);

      vi.spyOn(btn1, 'focus').mockImplementation(() => undefined);
      helper.focusCurrent();

      expect(btn1.focus).toHaveBeenCalled();
    });

    it('should not focus an element with aria-current="false"', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2', { 'aria-current': 'false' });
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);

      vi.spyOn(btn1, 'focus').mockImplementation(() => undefined);
      helper.focusCurrent();

      expect(btn1.focus).toHaveBeenCalled();
    });

    it('should fall back to the first focusable item when no selected/current element exists', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);

      vi.spyOn(btn1, 'focus').mockImplementation(() => undefined);
      helper.focusCurrent();

      expect(btn1.focus).toHaveBeenCalled();
    });

    it('should not throw when container has no focusable items', () => {
      const helper = new FocusHelper(container);
      expect(() => helper.focusCurrent()).not.toThrow();
    });
  });

  describe('focusNext', () => {
    it('should move focus to the next element', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);
      btn1.focus();

      vi.spyOn(btn2, 'focus').mockImplementation(() => undefined);
      helper.focusNext();

      expect(btn2.focus).toHaveBeenCalled();
    });

    it('should wrap around to the first element when called on the last', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);
      btn2.focus();

      vi.spyOn(btn1, 'focus').mockImplementation(() => undefined);
      helper.focusNext();

      expect(btn1.focus).toHaveBeenCalled();
    });

    it('should do nothing when no element is focused', () => {
      const btn1 = createButton('btn1');
      container.appendChild(btn1);
      const helper = new FocusHelper(container);

      vi.spyOn(btn1, 'focus').mockImplementation(() => undefined);
      helper.focusNext();

      expect(btn1.focus).not.toHaveBeenCalled();
    });
  });

  describe('focusPrevious', () => {
    it('should move focus to the previous element', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);
      btn2.focus();

      vi.spyOn(btn1, 'focus').mockImplementation(() => undefined);
      helper.focusPrevious();

      expect(btn1.focus).toHaveBeenCalled();
    });

    it('should wrap around to the last element when called on the first', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      const btn3 = createButton('btn3');
      container.append(btn1, btn2, btn3);
      const helper = new FocusHelper(container);
      btn1.focus();

      vi.spyOn(btn3, 'focus').mockImplementation(() => undefined);
      helper.focusPrevious();

      expect(btn3.focus).toHaveBeenCalled();
    });

    it('should do nothing when no element is focused', () => {
      const btn1 = createButton('btn1');
      container.appendChild(btn1);
      const helper = new FocusHelper(container);

      vi.spyOn(btn1, 'focus').mockImplementation(() => undefined);
      helper.focusPrevious();

      expect(btn1.focus).not.toHaveBeenCalled();
    });
  });

  describe('getFocusedItemIndex', () => {
    it('should return the index of the currently focused element', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);
      btn2.focus();

      expect(helper.getFocusedItemIndex()).toBe(1);
    });

    it('should return 0 when the first element is focused', () => {
      const btn1 = createButton('btn1');
      const btn2 = createButton('btn2');
      container.append(btn1, btn2);
      const helper = new FocusHelper(container);
      btn1.focus();

      expect(helper.getFocusedItemIndex()).toBe(0);
    });

    it('should return -1 when no element is focused', () => {
      const btn = createButton('btn');
      container.appendChild(btn);
      const helper = new FocusHelper(container);

      expect(helper.getFocusedItemIndex()).toBe(-1);
    });
  });

  describe('getFocusedItem', () => {
    it('should return the focused element within the container', () => {
      const btn = createButton('btn');
      container.appendChild(btn);
      const helper = new FocusHelper(container);
      btn.focus();

      expect(helper.getFocusedItem()).toBe(btn);
    });

    it('should return null when no element is focused', () => {
      const btn = createButton('btn');
      container.appendChild(btn);
      const helper = new FocusHelper(container);

      expect(helper.getFocusedItem()).toBeNull();
    });

    it('should return null when a focused element is outside the container', () => {
      const outsideBtn = createButton('outside');
      document.body.appendChild(outsideBtn);
      const helper = new FocusHelper(container);
      outsideBtn.focus();

      expect(helper.getFocusedItem()).toBeNull();

      document.body.removeChild(outsideBtn);
    });
  });
});
