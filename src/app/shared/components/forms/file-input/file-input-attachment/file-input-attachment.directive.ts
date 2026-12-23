import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { cssClasses } from '@shared/tools/css-classes.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

export type FileInputAttachmentFile = File | { name: string };

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: '[acteeFileInputAttachment]',
  imports: [IconComponent, ButtonComponent],
  templateUrl: './file-input-attachment.directive.html',
  styleUrl: './file-input-attachment.directive.less',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClass()',
  },
})
export class FileInputAttachmentDirective {
  /** File-like object related to the attachment. Can be the File object, or an object extending { name: string } (for display purposes only, like readonly mode). */
  readonly file = input.required<FileInputAttachmentFile>();

  /** URL for downloading item when attachment is in readonly mode. */
  readonly downloadURL = input('');

  /** Readonly mode. Set to `true` for downloadable attachment, to `false` otherwise. */
  readonly readonly = input(false, { transform: booleanAttribute });

  /** Unavailable file. Only useful for `readonly` mode, when the url is broken. */
  readonly unavailable = input(false, { transform: booleanAttribute });

  /** Error state of the attachment. */
  readonly error = input(false, { transform: booleanAttribute });

  /** Aria label for the remove button, needs to always be set as there is only an icon inside of the button. */
  readonly removeAriaLabel = input.required<string>();

  /** Aria label for the download button, needs to always be set as there is only an icon inside of the button. */
  readonly downloadAriaLabel = input.required<string>();

  /** Optional progress to show that the file is currently being uploaded. Should be between 0 and 100 (default). */
  readonly progress = input(100, {
    transform: (progress: number) =>
      Math.min(100, Math.max(0, numberAttribute(progress ?? 100))),
  });

  /** Event emitted when the button is clicked in `editable` mode (remove). File removal handling is delegated to the consumer.  */
  readonly remove = output<void>();

  protected readonly hostClass = computed(() =>
    cssClasses('actee-file-input-attachment', {
      unavailable: this.unavailable(),
      error: this.error(),
    }),
  );

  /** Aria label of the remove/download button depending on `readonly` mode. */
  protected readonly ariaLabel = computed(() =>
    this.readonly() ? this.downloadAriaLabel() : this.removeAriaLabel(),
  );

  onCtaClicked(): void {
    if (this.readonly()) {
      this._downloadAttachment();
    } else {
      this.remove.emit();
    }
  }

  private _downloadAttachment(): void {
    const anchorEl = document.createElement('a');
    anchorEl.href = this.downloadURL();
    anchorEl.target = '_blank';
    anchorEl.download = this.file().name ?? '';
    document.body.appendChild(anchorEl);
    anchorEl.click();
    anchorEl.remove();
  }
}
