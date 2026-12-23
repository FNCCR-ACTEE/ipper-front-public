import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { FileInputAttachmentDirective } from '@shared/components/forms/file-input/file-input-attachment/file-input-attachment.directive';

const MOCK_FILE = new File(['content'], 'document.pdf', { type: 'application/pdf' });

@Component({
  imports: [FileInputAttachmentDirective],
  template: `
    <div
      acteeFileInputAttachment
      removeAriaLabel="Remove file"
      downloadAriaLabel="Download file"
      [file]="file()"
      [readonly]="readonly()"
      [unavailable]="unavailable()"
      [error]="error()"
      [progress]="progress()"
      [downloadURL]="downloadURL()"
      (remove)="onRemove()"
    ></div>
  `,
})
class HostComponent {
  readonly file = signal<File | { name: string }>(MOCK_FILE);
  readonly readonly = signal(false);
  readonly unavailable = signal(false);
  readonly error = signal(false);
  readonly progress = signal(100);
  readonly downloadURL = signal('');
  removeCalled = false;
  onRemove(): void {
    this.removeCalled = true;
  }
}

describe('FileInputAttachmentDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  function attachment(): HTMLElement {
    return fixture.nativeElement.querySelector('.actee-file-input-attachment');
  }

  function cta(): HTMLElement | null {
    return fixture.nativeElement.querySelector('.actee-file-input-attachment__cta');
  }

  function ctaButton(): HTMLButtonElement | null {
    return fixture.nativeElement.querySelector(
      '.actee-file-input-attachment__cta button',
    );
  }

  function ctaIcon(): HTMLElement | null {
    return fixture.nativeElement.querySelector(
      '.actee-file-input-attachment__cta actee-icon',
    );
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FileInputAttachmentDirective, HostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('CSS classes', () => {
    it('should have the base class', () => {
      expect(attachment()).toBeTruthy();
    });

    it('should toggle --unavailable modifier with the unavailable input', async () => {
      host.unavailable.set(true);
      await fixture.whenStable();
      expect(
        attachment().classList.contains('actee-file-input-attachment--unavailable'),
      ).toBe(true);

      host.unavailable.set(false);
      await fixture.whenStable();
      expect(
        attachment().classList.contains('actee-file-input-attachment--unavailable'),
      ).toBe(false);
    });

    it('should toggle --error modifier with the error input', async () => {
      host.error.set(true);
      await fixture.whenStable();
      expect(attachment().classList.contains('actee-file-input-attachment--error')).toBe(
        true,
      );

      host.error.set(false);
      await fixture.whenStable();
      expect(attachment().classList.contains('actee-file-input-attachment--error')).toBe(
        false,
      );
    });
  });

  describe('file name', () => {
    it('should display the file name', () => {
      expect(fixture.nativeElement.textContent).toContain('document.pdf');
    });

    it('should display the name from a plain object', async () => {
      host.file.set({ name: 'report.xlsx' });
      await fixture.whenStable();
      expect(fixture.nativeElement.textContent).toContain('report.xlsx');
    });
  });

  describe('CTA button', () => {
    it('should render the CTA button when progress is 100 and not unavailable', () => {
      expect(cta()).toBeTruthy();
    });

    it('should show the delete icon when not readonly', () => {
      // actee-icon sets its name as a CSS class via [class]="name()"
      expect(ctaIcon()?.classList.contains('delete')).toBe(true);
    });

    it('should show the download icon when readonly', async () => {
      host.readonly.set(true);
      await fixture.whenStable();
      expect(ctaIcon()?.classList.contains('download')).toBe(true);
    });

    it('should not render the CTA button when unavailable is true', async () => {
      host.unavailable.set(true);
      await fixture.whenStable();
      expect(cta()).toBeNull();
    });

    it('should not render the CTA button when progress is below 100', async () => {
      host.progress.set(50);
      await fixture.whenStable();
      expect(cta()).toBeNull();
    });

    it('should emit remove when the CTA button is clicked in editable mode', async () => {
      ctaButton()?.click();
      await fixture.whenStable();
      expect(host.removeCalled).toBe(true);
    });

    it('should not emit remove when the CTA button is clicked in readonly mode', async () => {
      host.readonly.set(true);
      await fixture.whenStable();

      const appendedElements: Node[] = [];
      vi.spyOn(document.body, 'appendChild').mockImplementation(((el: Node) => {
        appendedElements.push(el);
        return el;
      }) as typeof document.body.appendChild);

      ctaButton()?.click();
      await fixture.whenStable();

      expect(host.removeCalled).toBe(false);
    });
  });

  describe('aria label', () => {
    it('should apply removeAriaLabel to the CTA button when not readonly', () => {
      // The inner <button> rendered by actee-button carries the aria-label
      expect(ctaButton()?.getAttribute('aria-label')).toBe('Remove file');
    });

    it('should apply downloadAriaLabel to the CTA button when readonly', async () => {
      host.readonly.set(true);
      await fixture.whenStable();
      expect(ctaButton()?.getAttribute('aria-label')).toBe('Download file');
    });
  });

  describe('progress bar', () => {
    it('should show a progress bar when progress is below 100', async () => {
      host.progress.set(60);
      await fixture.whenStable();
      const progressEl = fixture.nativeElement.querySelector('progress');
      expect(progressEl).toBeTruthy();
      expect(progressEl.value).toBe(60);
    });

    it('should clamp progress to 0 when a negative value is provided', async () => {
      host.progress.set(-10);
      await fixture.whenStable();
      const progressEl = fixture.nativeElement.querySelector('progress');
      expect(progressEl.value).toBe(0);
    });

    it('should clamp progress to 100 when a value above 100 is provided', async () => {
      host.progress.set(150);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('progress')).toBeNull();
      expect(cta()).toBeTruthy();
    });

    it('should hide the progress bar and show the CTA when progress reaches 100', async () => {
      host.progress.set(80);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('progress')).toBeTruthy();

      host.progress.set(100);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('progress')).toBeNull();
      expect(cta()).toBeTruthy();
    });
  });

  describe('download', () => {
    it('should trigger a download with the correct href and filename when CTA clicked in readonly mode', async () => {
      host.readonly.set(true);
      host.downloadURL.set('https://example.com/file.pdf');
      await fixture.whenStable();

      const appendedAnchors: HTMLAnchorElement[] = [];
      vi.spyOn(document.body, 'appendChild').mockImplementation(((el: Node) => {
        if ((el as HTMLElement).tagName === 'A') {
          appendedAnchors.push(el as HTMLAnchorElement);
        }
        return el;
      }) as typeof document.body.appendChild);

      ctaButton()?.click();
      await fixture.whenStable();

      expect(appendedAnchors.length).toBe(1);
      expect(appendedAnchors[0].href).toContain('https://example.com/file.pdf');
      expect(appendedAnchors[0].download).toBe('document.pdf');
    });
  });
});
