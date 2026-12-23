import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { FileInputDirective } from '@shared/components/forms/file-input/file-input.directive';

const FILE_A = new File(['a'], 'a.pdf', { type: 'application/pdf' });
const FILE_B = new File(['b'], 'b.pdf', { type: 'application/pdf' });

function createFileList(...files: File[]): FileList {
  const dt = new DataTransfer();
  files.forEach((f) => dt.items.add(f));
  return dt.files;
}

function mockDrop(dataTransfer: DataTransfer): DragEvent {
  return {
    preventDefault: () => undefined,
    stopPropagation: () => undefined,
    dataTransfer,
  } as unknown as DragEvent;
}

describe('FileInputDirective', () => {
  let fixture: ComponentFixture<FileInputDirective>;
  let directive: FileInputDirective;
  let host: HTMLButtonElement;
  let hiddenInput: HTMLInputElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FileInputDirective],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(FileInputDirective);
    directive = fixture.componentInstance;
    host = fixture.nativeElement;
    await fixture.whenStable();

    hiddenInput = host.querySelector('input[type="file"]')!;
  });

  it('should create', () => {
    expect(directive).toBeTruthy();
  });

  describe('CSS classes', () => {
    it('should have the base class', () => {
      expect(host.classList.contains('actee-file-input')).toBe(true);
    });

    it('should toggle --dragover modifier while dragging over', async () => {
      host.dispatchEvent(new DragEvent('dragover', { bubbles: true }));
      await fixture.whenStable();
      expect(host.classList.contains('actee-file-input--dragover')).toBe(true);

      host.dispatchEvent(new DragEvent('dragleave', { bubbles: true }));
      await fixture.whenStable();
      expect(host.classList.contains('actee-file-input--dragover')).toBe(false);
    });

    it('should toggle --error modifier with the state input', async () => {
      fixture.componentRef.setInput('state', 'error');
      await fixture.whenStable();
      expect(host.classList.contains('actee-input--error')).toBe(true);

      fixture.componentRef.setInput('state', 'default');
      await fixture.whenStable();
      expect(host.classList.contains('actee-input--error')).toBe(false);
    });
  });

  describe('hidden input', () => {
    it('should forward the multiple input', async () => {
      fixture.componentRef.setInput('multiple', true);
      await fixture.whenStable();
      expect(hiddenInput.multiple).toBe(true);

      fixture.componentRef.setInput('multiple', false);
      await fixture.whenStable();
      expect(hiddenInput.multiple).toBe(false);
    });

    it('should forward the accept input', async () => {
      fixture.componentRef.setInput('accept', 'image/*');
      await fixture.whenStable();
      expect(hiddenInput.accept).toBe('image/*');
    });
  });

  describe('click', () => {
    it('should trigger a click on the hidden input when the host is clicked', () => {
      vi.spyOn(hiddenInput, 'click').mockImplementation(() => undefined);
      host.click();
      expect(hiddenInput.click).toHaveBeenCalledTimes(1);
    });
  });

  describe('drag and drop', () => {
    it('should clear the --dragover class on drop', async () => {
      host.dispatchEvent(new DragEvent('dragover', { bubbles: true }));
      await fixture.whenStable();

      directive.onDrop(mockDrop(new DataTransfer()));
      await fixture.whenStable();

      expect(host.classList.contains('actee-file-input--dragover')).toBe(false);
    });

    it('should update files on drop', async () => {
      const dt = new DataTransfer();
      dt.items.add(FILE_A);
      directive.onDrop(mockDrop(dt));
      await fixture.whenStable();

      expect(directive.files().length).toBe(1);
      expect(directive.files()[0].name).toBe('a.pdf');
    });

    it('should not update files when dropped with no files', async () => {
      directive.onDrop(mockDrop(new DataTransfer()));
      await fixture.whenStable();

      expect(directive.files().length).toBe(0);
    });

    it('should replace existing files on drop when multiple is false', async () => {
      const dt1 = new DataTransfer();
      dt1.items.add(FILE_A);
      directive.onDrop(mockDrop(dt1));

      const dt2 = new DataTransfer();
      dt2.items.add(FILE_B);
      directive.onDrop(mockDrop(dt2));
      await fixture.whenStable();

      expect(directive.files().length).toBe(1);
      expect(directive.files()[0].name).toBe('b.pdf');
    });

    it('should append files on drop when multiple is true', async () => {
      fixture.componentRef.setInput('multiple', true);
      await fixture.whenStable();

      const dt1 = new DataTransfer();
      dt1.items.add(FILE_A);
      directive.onDrop(mockDrop(dt1));

      const dt2 = new DataTransfer();
      dt2.items.add(FILE_B);
      directive.onDrop(mockDrop(dt2));
      await fixture.whenStable();

      expect(directive.files().length).toBe(2);
    });
  });

  describe('file input change', () => {
    it('should update files when the hidden input changes', async () => {
      Object.defineProperty(hiddenInput, 'files', {
        value: createFileList(FILE_A),
        configurable: true,
      });
      directive.onInputChange();
      await fixture.whenStable();

      expect(directive.files().length).toBe(1);
      expect(directive.files()[0].name).toBe('a.pdf');
    });

    it('should replace existing files when multiple is false', async () => {
      Object.defineProperty(hiddenInput, 'files', {
        value: createFileList(FILE_A),
        configurable: true,
      });
      directive.onInputChange();

      Object.defineProperty(hiddenInput, 'files', {
        value: createFileList(FILE_B),
        configurable: true,
      });
      directive.onInputChange();
      await fixture.whenStable();

      expect(directive.files().length).toBe(1);
      expect(directive.files()[0].name).toBe('b.pdf');
    });

    it('should append files when multiple is true', async () => {
      fixture.componentRef.setInput('multiple', true);
      await fixture.whenStable();

      Object.defineProperty(hiddenInput, 'files', {
        value: createFileList(FILE_A),
        configurable: true,
      });
      directive.onInputChange();

      Object.defineProperty(hiddenInput, 'files', {
        value: createFileList(FILE_B),
        configurable: true,
      });
      directive.onInputChange();
      await fixture.whenStable();

      expect(directive.files().length).toBe(2);
    });
  });

  describe('ControlValueAccessor', () => {
    describe('writeValue', () => {
      it('should set the files signal', async () => {
        directive.writeValue([FILE_A, FILE_B]);
        await fixture.whenStable();
        expect(directive.files().length).toBe(2);
        expect(directive.files()[0].name).toBe('a.pdf');
        expect(directive.files()[1].name).toBe('b.pdf');
      });

      it('should set files to empty array when called with null', async () => {
        directive.writeValue([FILE_A]);
        directive.writeValue(null as unknown as File[]);
        await fixture.whenStable();
        expect(directive.files()).toEqual([]);
      });

      it('should set files to empty array when called with undefined', async () => {
        directive.writeValue([FILE_A]);
        directive.writeValue(undefined as unknown as File[]);
        await fixture.whenStable();
        expect(directive.files()).toEqual([]);
      });
    });

    describe('registerOnChange', () => {
      it('should call onChange when files are added via drop', async () => {
        const onChangeSpy = vi.fn();
        directive.registerOnChange(onChangeSpy);
        const dt = new DataTransfer();
        dt.items.add(FILE_A);
        directive.onDrop(mockDrop(dt));
        await fixture.whenStable();
        expect(onChangeSpy).toHaveBeenCalledExactlyOnceWith([FILE_A]);
      });

      it('should call onChange when files are added via input change', async () => {
        const onChangeSpy = vi.fn();
        directive.registerOnChange(onChangeSpy);
        Object.defineProperty(hiddenInput, 'files', {
          value: createFileList(FILE_A),
          configurable: true,
        });
        directive.onInputChange();
        await fixture.whenStable();
        expect(onChangeSpy).toHaveBeenCalledExactlyOnceWith([FILE_A]);
      });

      it('should not call onChange when dropped with no files', async () => {
        const onChangeSpy = vi.fn();
        directive.registerOnChange(onChangeSpy);
        directive.onDrop(mockDrop(new DataTransfer()));
        await fixture.whenStable();
        expect(onChangeSpy).not.toHaveBeenCalled();
      });
    });

    describe('registerOnTouched', () => {
      it('should call onTouched when files are added via drop', async () => {
        const onTouchedSpy = vi.fn();
        directive.registerOnTouched(onTouchedSpy);
        const dt = new DataTransfer();
        dt.items.add(FILE_A);
        directive.onDrop(mockDrop(dt));
        await fixture.whenStable();
        expect(onTouchedSpy).toHaveBeenCalledTimes(1);
      });

      it('should call onTouched when files are added via input change', async () => {
        const onTouchedSpy = vi.fn();
        directive.registerOnTouched(onTouchedSpy);
        Object.defineProperty(hiddenInput, 'files', {
          value: createFileList(FILE_B),
          configurable: true,
        });
        directive.onInputChange();
        await fixture.whenStable();
        expect(onTouchedSpy).toHaveBeenCalledTimes(1);
      });
    });

    describe('setDisabledState', () => {
      it('should disable the host button', async () => {
        directive.setDisabledState(true);
        await fixture.whenStable();
        expect(host.disabled).toBe(true);
      });

      it('should re-enable the host button', async () => {
        directive.setDisabledState(true);
        await fixture.whenStable();
        directive.setDisabledState(false);
        await fixture.whenStable();
        expect(host.disabled).toBeFalsy();
      });

      it('should update the disabled signal', async () => {
        directive.setDisabledState(true);
        await fixture.whenStable();
        expect(directive.disabled()).toBe(true);
        directive.setDisabledState(false);
        await fixture.whenStable();
        expect(directive.disabled()).toBe(false);
      });
    });
  });
});
