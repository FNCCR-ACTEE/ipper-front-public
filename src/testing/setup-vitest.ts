// Rend les utilitaires zone.js (fakeAsync, tick, waitForAsync) compatibles avec
// le cycle de vie des tests Vitest.
import 'zone.js/plugins/vitest-patch';
import '@testing-library/jest-dom/vitest';

/* eslint-disable @typescript-eslint/no-empty-function */
class ResizeObserverStub implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

class IntersectionObserverStub implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '0px';
  readonly scrollMargin: string = '0px';
  readonly thresholds: readonly number[] = [0];

  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}
/* eslint-enable @typescript-eslint/no-empty-function */

globalThis.ResizeObserver ??= ResizeObserverStub;
globalThis.IntersectionObserver ??= IntersectionObserverStub;

class DataTransferStub {
  private readonly _files: File[] = [];
  private readonly _data = new Map<string, string>();

  readonly items = {
    add: (file: File): void => {
      this._files.push(file);
    },
  };

  get files(): FileList {
    const files = this._files;
    return {
      length: files.length,
      item: (i: number) => files[i] ?? null,
      [Symbol.iterator]: () => files[Symbol.iterator](),
      ...Object.fromEntries(files.map((f, i) => [i, f])),
    } as unknown as FileList;
  }

  get types(): readonly string[] {
    return [...this._data.keys()];
  }

  setData(format: string, data: string): void {
    this._data.set(format, data);
  }

  getData(format: string): string {
    return this._data.get(format) ?? '';
  }

  clearData(): void {
    this._data.clear();
  }
}

class DragEventStub extends Event {
  readonly dataTransfer: DataTransfer | null;
  constructor(type: string, init: EventInit & { dataTransfer?: DataTransfer } = {}) {
    super(type, init);
    this.dataTransfer = init.dataTransfer ?? null;
  }
}

class ClipboardEventStub extends Event {
  readonly clipboardData: DataTransfer | null;
  constructor(type: string, init: EventInit & { clipboardData?: DataTransfer } = {}) {
    super(type, init);
    this.clipboardData = init.clipboardData ?? null;
  }
}

globalThis.DataTransfer ??= DataTransferStub as unknown as typeof DataTransfer;
globalThis.DragEvent ??= DragEventStub as unknown as typeof DragEvent;
globalThis.ClipboardEvent ??= ClipboardEventStub as unknown as typeof ClipboardEvent;
