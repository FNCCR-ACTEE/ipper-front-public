import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldTree, form, FormField } from '@angular/forms/signals';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { getMessageError } from './error-messages';
import {
  SIREN_UNKNOWN_ERROR,
  sirenField,
  SirenFieldOptions,
} from './signal-async-validators';

@Component({
  selector: 'ipper-siren-input-host',
  imports: [FormField],
  template: '<input [formField]="field()" />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class SirenInputHostComponent {
  readonly field = input.required<FieldTree<string>>();
}

describe('signal-async-validators', () => {
  describe('sirenField', () => {
    const resolve = vi.fn();

    beforeEach(() => {
      vi.useFakeTimers();
      resolve.mockReset();
      resolve.mockResolvedValue({ id: '237500079', nom: 'Région Île-de-France' });
      TestBed.configureTestingModule({
        providers: [{ provide: SirenLookupService, useValue: { resolve } }],
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function createSirenForm(siren: string, options?: SirenFieldOptions) {
      const model = signal({ siren });
      return TestBed.runInInjectionContext(() =>
        form(model, (p) => sirenField(p.siren, options)),
      );
    }

    async function flushLookup(): Promise<void> {
      TestBed.tick();
      await vi.advanceTimersByTimeAsync(0);
      TestBed.tick();
    }

    it('reports a malformed SIREN immediately without lookup (ER_032)', () => {
      const frm = createSirenForm('12345');
      TestBed.tick();
      expect(
        frm
          .siren()
          .errors()
          .map((error) => error.kind),
      ).toEqual(['invalidSirenFormat']);
      expect(frm.siren().errors()[0].message).toBe(getMessageError('ER_032'));
      expect(resolve).not.toHaveBeenCalled();
    });

    it('keeps the field pending during the lookup', async () => {
      let found!: (op: unknown) => void;
      resolve.mockReturnValue(new Promise((done) => (found = done)));
      const frm = createSirenForm('237500079');
      TestBed.tick();
      expect(frm.siren().pending()).toBe(true);

      found({ id: '237500079' });
      await flushLookup();

      expect(resolve).toHaveBeenCalledExactlyOnceWith('237500079');
      expect(frm.siren().pending()).toBe(false);
      expect(frm.siren().valid()).toBe(true);
    });

    it('reports an unknown SIREN with the given message', async () => {
      resolve.mockRejectedValue(new Error('not found'));
      const frm = createSirenForm('123456789', { message: getMessageError('ER_033') });

      await flushLookup();

      expect(
        frm
          .siren()
          .errors()
          .map((error) => error.kind),
      ).toEqual([SIREN_UNKNOWN_ERROR]);
      expect(frm.siren().errors()[0].message).toBe(getMessageError('ER_033'));
    });

    it('does not look up an untouched SIREN when the lookup is restricted to dirty fields', async () => {
      const frm = createSirenForm('237500079', { lookupOnlyWhenDirty: true });

      await flushLookup();

      expect(resolve).not.toHaveBeenCalled();
      expect(frm.siren().pending()).toBe(false);
    });

    it('looks up a dirty SIREN when the lookup is restricted to dirty fields', async () => {
      const frm = createSirenForm('', { lookupOnlyWhenDirty: true });
      frm.siren().value.set('237500079');
      frm.siren().markAsDirty();

      await flushLookup();

      expect(resolve).toHaveBeenCalledExactlyOnceWith('237500079');
    });

    it('clears the unknown SIREN error once the field is reset', async () => {
      resolve.mockRejectedValue(new Error('not found'));
      const frm = createSirenForm('', { lookupOnlyWhenDirty: true });
      frm.siren().value.set('123456789');
      frm.siren().markAsDirty();
      await flushLookup();
      expect(frm.siren().invalid()).toBe(true);

      frm.siren().reset();
      TestBed.tick();

      expect(frm.siren().invalid()).toBe(false);
    });

    describe('debounce of the typed value', () => {
      async function typeInInput(options?: SirenFieldOptions) {
        const frm = createSirenForm('', options);
        const fixture = TestBed.createComponent(SirenInputHostComponent);
        fixture.componentRef.setInput('field', frm.siren);
        fixture.detectChanges();
        const element: HTMLInputElement = fixture.nativeElement.querySelector('input');
        element.value = '237500079';
        element.dispatchEvent(new Event('input'));
        return { frm, element };
      }

      it('writes the typed SIREN in the model after 300 ms by default', async () => {
        const { frm } = await typeInInput();

        expect(frm.siren().value()).toBe('');
        await vi.advanceTimersByTimeAsync(300);
        expect(frm.siren().value()).toBe('237500079');
      });

      it('writes the typed SIREN in the model on blur', async () => {
        const { frm, element } = await typeInInput();

        element.dispatchEvent(new Event('blur'));

        expect(frm.siren().value()).toBe('237500079');
      });

      it('writes the typed SIREN in the model at once without debounce', async () => {
        const { frm } = await typeInInput({ debounceMs: 0 });

        expect(frm.siren().value()).toBe('237500079');
      });
    });
  });
});
