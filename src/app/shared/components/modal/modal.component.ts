import {
  afterNextRender,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  Type,
  viewChild,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { animate, state, style, transition, trigger } from '@angular/animations';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { OverlayStackService } from '@shared/services/overlay-stack.service';
import type { OverlayHandle } from '@shared/services/overlay-stack.service';
import { A11yModule } from '@angular/cdk/a11y';
import { ModalEvent, ModalService } from './modal.service';

@Component({
  selector: 'ipper-modal',
  imports: [NgComponentOutlet, ButtonDirective, IconComponent, A11yModule],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.less',
  animations: [
    trigger('toggleCurtain', [
      state(
        'closed',
        style({
          opacity: 0,
          'backdrop-filter': 'blur(4px) opacity(0)',
        }),
      ),
      state(
        'opened',
        style({
          opacity: 1,
          'backdrop-filter': 'blur(4px) opacity(1)',
        }),
      ),
      transition('* => *', [animate('200ms')]),
    ]),
    trigger('toggleModal', [
      state(
        'closed',
        style({
          transform: 'translate3d(0, 30px, 0) scale(.9)',
          opacity: 0,
        }),
      ),
      state(
        'opened',
        style({
          transform: 'translate3d(0, 0, 0) scale(1)',
          opacity: 1,
        }),
      ),
      transition('* => *', [animate('200ms 200ms ease-out')]),
    ]),
  ],
})
export class ModalComponent {
  private _service = inject(ModalService);
  private _overlayStack = inject(OverlayStackService);
  private _destroyRef = inject(DestroyRef);
  private readonly _detectorRef = inject(ChangeDetectorRef);
  private readonly _injector = inject(Injector);
  private readonly _modalTitleRef =
    viewChild<ElementRef<HTMLHeadingElement>>('modalTitleRef');
  private _overlayHandle: OverlayHandle | undefined;
  public modalTitle: string | undefined;
  public componentType!: Type<unknown> | null;
  public componentInjector: Injector | undefined;
  public opened: boolean = false;
  public size: 'xsmall' | 'small' | 'large' = 'small';
  public hideCloseButton: boolean = false;
  public closeIconOnly: boolean = false;

  constructor() {
    this._destroyRef.onDestroy(() => this._overlayHandle?.unregister());

    this._service.events.pipe(takeUntilDestroyed()).subscribe({
      next: (event) => {
        if (event === undefined || event.type === 'close') {
          this.close();
        } else {
          this.open(event);
        }
      },
      error: (error) => {
        console.error('Modal service subscription error:', error);
        // Keep component in a stable state on error
        this.close();
      },
    });
  }

  private close(): void {
    this._overlayHandle?.unregister();
    this._overlayHandle = undefined;
    this.opened = false;
    this.componentType = null;
    this.componentInjector = undefined;
    this.modalTitle = undefined;
    this.hideCloseButton = false;
    this.closeIconOnly = false;
    this._detectorRef.detectChanges();
  }

  public closeModal(): void {
    this._service.close();
  }

  private open(event: ModalEvent): void {
    this._overlayHandle?.unregister();
    this._overlayHandle = this._overlayStack.register(() => this.closeModal());
    this.componentType = event.component;
    this.componentInjector = event.injector;
    if (event.title) {
      this.modalTitle = event.title;
    }
    this.size = event.size || 'small';
    this.hideCloseButton = event.hideCloseButton || false;
    this.closeIconOnly = event.closeIconOnly || false;
    this.opened = true;
    // L'état de la modale n'est pas signalisé et il est muté depuis une souscription :
    // sans marquage explicite, un ancêtre OnPush (AppComponent) empêche le rendu.
    this._detectorRef.markForCheck();

    afterNextRender(() => this._modalTitleRef()?.nativeElement.focus(), {
      injector: this._injector,
    });
  }
}
