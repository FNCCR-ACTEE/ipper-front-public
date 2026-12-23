const DEFAULT_CHAR_WIDTH = 10;

interface Saved {
  elementRect: PropertyDescriptor | undefined;
  rangeRect: PropertyDescriptor | undefined;
  offsetWidth: PropertyDescriptor | undefined;
  offsetHeight: PropertyDescriptor | undefined;
  innerText: PropertyDescriptor | undefined;
}

let saved: Saved | null = null;
let charWidth = DEFAULT_CHAR_WIDTH;

/** Longueur du texte d'un nœud, espaces de bord ignorés comme le fait le rendu. */
function textLength(node: Node): number {
  return (node.textContent ?? '').trim().length;
}

function px(value: string | null | undefined): number {
  if (!value) return 0;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Lit une propriété de style en passant par le style calculé, avec repli sur le
 * style inline : jsdom n'expose pas toujours les longhands d'un raccourci.
 */
function styleValue(element: HTMLElement, longhand: string, shorthand: string): number {
  const computed = getComputedStyle(element);
  const fromComputed = px(computed.getPropertyValue(longhand));
  if (fromComputed) return fromComputed;

  const inlineLonghand = px(element.style.getPropertyValue(longhand));
  if (inlineLonghand) return inlineLonghand;

  // `padding: 4px` ou `padding: 4px 8px` -> on retient la composante horizontale.
  const parts = element.style.getPropertyValue(shorthand).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 0;
  return px(parts.length === 1 ? parts[0] : parts[1]);
}

function horizontalPadding(element: HTMLElement): number {
  return (
    styleValue(element, 'padding-left', 'padding') + styleValue(element, 'padding-right', 'padding')
  );
}

function horizontalBorder(element: HTMLElement): number {
  return (
    styleValue(element, 'border-left-width', 'border-width') +
    styleValue(element, 'border-right-width', 'border-width')
  );
}

/** Échelle cumulée des `transform: scale()` portés par les ancêtres et l'élément. */
function accumulatedScale(element: Element): number {
  let scale = 1;
  let current: Element | null = element;

  while (current) {
    const transform = (current as HTMLElement).style?.transform ?? '';
    const scaleMatch = /scale\(\s*([\d.]+)/.exec(transform);
    if (scaleMatch) scale *= Number.parseFloat(scaleMatch[1]);

    const matrixMatch = /matrix\(\s*([\d.]+)/.exec(transform);
    if (matrixMatch && !scaleMatch) scale *= Number.parseFloat(matrixMatch[1]);

    current = current.parentElement;
  }

  return scale;
}

/**
 * Largeur de la boîte de contenu : la largeur inline si elle est donnée en
 * pixels, sinon la largeur du texte (`max-content`, `auto`, ou rien).
 */
function contentBoxWidth(element: HTMLElement): number {
  const inline = element.style.width;
  if (inline && inline.endsWith('px')) return px(inline);
  return textLength(element) * charWidth;
}

/** Boîte de bordure, non mise à l'échelle — ce que renvoie `offsetWidth`. */
function borderBoxWidth(element: HTMLElement): number {
  const boxSizing =
    getComputedStyle(element).boxSizing || element.style.getPropertyValue('box-sizing');
  const spacing = horizontalPadding(element) + horizontalBorder(element);
  // En `border-box`, la largeur declaree inclut deja padding et bordures.
  return boxSizing === 'border-box'
    ? Math.max(contentBoxWidth(element), spacing)
    : contentBoxWidth(element) + spacing;
}

function makeRect(width: number, height: number): DOMRect {
  return {
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect;
}

/** Installe le modèle. Idempotent : un second appel ne réenregistre rien. */
export function installJsdomLayout(options: { charWidth?: number } = {}): void {
  charWidth = options.charWidth ?? DEFAULT_CHAR_WIDTH;
  if (saved) return;

  saved = {
    elementRect: Object.getOwnPropertyDescriptor(Element.prototype, 'getBoundingClientRect'),
    rangeRect: Object.getOwnPropertyDescriptor(Range.prototype, 'getBoundingClientRect'),
    offsetWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'),
    offsetHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight'),
    innerText: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'innerText'),
  };

  const lineHeight = Math.round(charWidth * 1.2);

  Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
    configurable: true,
    writable: true,
    value: function (this: Element): DOMRect {
      const element = this as HTMLElement;
      const scale = accumulatedScale(element);
      return makeRect(borderBoxWidth(element) * scale, lineHeight * scale);
    },
  });

  Object.defineProperty(Range.prototype, 'getBoundingClientRect', {
    configurable: true,
    writable: true,
    value: function (this: Range): DOMRect {
      const container = this.commonAncestorContainer;
      const anchor =
        container.nodeType === Node.ELEMENT_NODE
          ? (container as Element)
          : (container.parentElement ?? document.body);
      const scale = accumulatedScale(anchor);
      return makeRect(textLength(container) * charWidth * scale, lineHeight * scale);
    },
  });

  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return Math.round(borderBoxWidth(this));
    },
  });

  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      return lineHeight;
    },
  });

  // jsdom n'implemente pas innerText. Le code mesure s'en sert pour recuperer le
  // texte affiche ; textContent en est l'equivalent le plus proche ici.
  Object.defineProperty(HTMLElement.prototype, 'innerText', {
    configurable: true,
    get(this: HTMLElement) {
      return (this.textContent ?? '').replace(/\s+/g, ' ').trim();
    },
    set(this: HTMLElement, value: string) {
      this.textContent = value;
    },
  });
}

/** Rétablit le comportement d'origine de jsdom. */
export function uninstallJsdomLayout(): void {
  if (!saved) return;

  const restore = (target: object, key: string, descriptor: PropertyDescriptor | undefined) => {
    if (descriptor) Object.defineProperty(target, key, descriptor);
    else delete (target as Record<string, unknown>)[key];
  };

  restore(Element.prototype, 'getBoundingClientRect', saved.elementRect);
  restore(Range.prototype, 'getBoundingClientRect', saved.rangeRect);
  restore(HTMLElement.prototype, 'offsetWidth', saved.offsetWidth);
  restore(HTMLElement.prototype, 'offsetHeight', saved.offsetHeight);
  restore(HTMLElement.prototype, 'innerText', saved.innerText);

  saved = null;
  charWidth = DEFAULT_CHAR_WIDTH;
}
