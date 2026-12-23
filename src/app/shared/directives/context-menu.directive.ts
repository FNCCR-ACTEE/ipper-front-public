import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ApplicationRef,
  ComponentRef,
  createComponent,
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  inputBinding,
  outputBinding,
  Renderer2,
  signal,
} from '@angular/core';
import { DropoverItemComponent } from '@shared/components/dropovers/dropover-item/dropover-item.component';
import { DropoverComponent } from '@shared/components/dropovers/dropover/dropover.component';
import { IconName } from '@shared/components/icons/icon/icon-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  ActeePositionningService,
  ElementPosition,
} from '@shared/services/actee-positionning.service';
import {
  OverlayHandle,
  OverlayStackService,
} from '@shared/services/overlay-stack.service';

export interface MenuAction {
  label: string;
  icon?: IconName;
  /** Entrée non activable, par exemple « Renouveler » au plafond de clés. */
  disabled?: boolean;
  /** Action destructrice : le libellé reste rouge. */
  danger?: boolean;
  action: () => void;
}

@Directive({
  selector: '[acteeContextMenu]',
  standalone: true,
})
export class ContextMenuDirective {
  readonly actions = input.required<MenuAction[]>({ alias: 'acteeContextMenu' });
  readonly positioning = input<ElementPosition | undefined>(undefined, {
    alias: 'acteeContextMenuPositioning',
  });

  private readonly _element = inject(ElementRef<HTMLElement>);
  private readonly _renderer = inject(Renderer2);
  private readonly _document = inject(DOCUMENT);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _appRef = inject(ApplicationRef);
  private readonly _envInjector = inject(EnvironmentInjector);
  private readonly _overlayStack = inject(OverlayStackService);

  private _menuWrapper: HTMLElement | null = null;
  private _dropoverRef: ComponentRef<DropoverComponent> | null = null;
  private _itemRefs: ComponentRef<DropoverItemComponent>[] = [];
  private _iconRefs: ComponentRef<IconComponent>[] = [];
  private readonly _isVisible = signal(false);
  private _outsideClickListener: (() => void) | null = null;
  private _pendingListenerTimeout: ReturnType<typeof setTimeout> | null = null;
  private _overlayHandle: OverlayHandle | null = null;

  constructor() {
    afterNextRender({
      write: () => {
        this.setupEventListeners();
      },
    });

    this._destroyRef.onDestroy(() => {
      this.cleanup();
    });
  }

  private setupEventListeners(): void {
    const parent = this._element.nativeElement;
    this._renderer.listen(parent, 'click', (event: MouseEvent) => {
      event.stopPropagation();
      this.toggle();
    });
  }

  private toggle(): void {
    if (this._isVisible()) {
      this.hide();
    } else {
      this.show();
    }
  }

  private show(): void {
    if (this._isVisible()) return;

    // Enregistrement a l'ouverture, pas a la construction : sinon chaque
    // directive instanciee laisse une entree permanente dans la pile, donc
    // `hasOpenOverlays()` reste vrai et un menu ferme avale la touche Echap.
    this._overlayHandle = this._overlayStack.register(() => this.hide(), {
      clickOutsideElement: this._element.nativeElement,
    });

    this.createMenu();

    this._isVisible.set(true);
    this._pendingListenerTimeout = setTimeout(() => {
      this.addOutsideClickListener();
    });
  }

  private hide(): void {
    this._overlayHandle?.unregister();
    this._overlayHandle = null;
    this.destroyMenu();
    this._isVisible.set(false);
    this.removeOutsideClickListener();
  }

  private createMenu(): void {
    const wrapper = this._renderer.createElement('div');
    this._renderer.addClass(wrapper, 'actee-context-menu');
    this._menuWrapper = wrapper;

    const itemElements: Node[] = [];

    for (const menuAction of this.actions()) {
      const projectableNodes: Node[] = [];

      if (menuAction.icon) {
        const iconRef = createComponent(IconComponent, {
          environmentInjector: this._envInjector,
          bindings: [inputBinding('name', signal(menuAction.icon))],
        });
        this._appRef.attachView(iconRef.hostView);
        this._iconRefs.push(iconRef);
        projectableNodes.push(iconRef.location.nativeElement);
      }

      const labelSpan = this._renderer.createElement('span');
      const labelText = this._renderer.createText(menuAction.label);
      this._renderer.appendChild(labelSpan, labelText);
      projectableNodes.push(labelSpan);

      const itemRef = createComponent(DropoverItemComponent, {
        environmentInjector: this._envInjector,
        projectableNodes: [projectableNodes],
        bindings: [
          inputBinding('disabled', signal(menuAction.disabled === true)),
          inputBinding('danger', signal(menuAction.danger === true)),
          outputBinding('clicked', () => {
            menuAction.action();
            this.hide();
          }),
        ],
      });
      this._appRef.attachView(itemRef.hostView);

      this._itemRefs.push(itemRef);
      itemElements.push(itemRef.location.nativeElement);
    }

    this._dropoverRef = createComponent(DropoverComponent, {
      environmentInjector: this._envInjector,
      projectableNodes: [itemElements],
      bindings: [
        outputBinding('closed', () => {
          this.hide();
          this._element.nativeElement.focus();
        }),
      ],
    });
    this._dropoverRef.setInput('autoFocus', true);
    this._appRef.attachView(this._dropoverRef.hostView);

    const dropoverEl = this._dropoverRef.location.nativeElement as HTMLElement;
    this._renderer.setStyle(dropoverEl, 'width', 'auto');
    this._renderer.appendChild(wrapper, dropoverEl);
    this._renderer.appendChild(this._document.body, wrapper);

    requestAnimationFrame(() => {
      this.positionMenu(wrapper);
    });
  }

  private destroyMenu(): void {
    for (const iconRef of this._iconRefs) {
      this._appRef.detachView(iconRef.hostView);
      iconRef.destroy();
    }
    this._iconRefs = [];

    for (const itemRef of this._itemRefs) {
      this._appRef.detachView(itemRef.hostView);
      itemRef.destroy();
    }
    this._itemRefs = [];

    if (this._dropoverRef) {
      this._appRef.detachView(this._dropoverRef.hostView);
      this._dropoverRef.destroy();
      this._dropoverRef = null;
    }

    if (this._menuWrapper) {
      this._renderer.removeChild(this._document.body, this._menuWrapper);
      this._menuWrapper = null;
    }
  }

  private positionMenu(wrapper: HTMLElement): void {
    const parentRect = this._element.nativeElement.getBoundingClientRect();
    const wrapperRect = wrapper.getBoundingClientRect();

    const position = ActeePositionningService.setUpPosition(
      parentRect,
      wrapperRect,
      this.positioning() ?? 'bottom',
    );

    this._renderer.setStyle(wrapper, 'left', position.left);
    this._renderer.setStyle(wrapper, 'top', position.top);
  }

  private addOutsideClickListener(): void {
    this._outsideClickListener = this._renderer.listen(
      this._document,
      'click',
      (event: MouseEvent) => {
        const wrapper = this._menuWrapper;
        const target = event.target as Node;
        if (
          wrapper &&
          !wrapper.contains(target) &&
          !this._element.nativeElement.contains(target)
        ) {
          this.hide();
        }
      },
    );
  }

  private removeOutsideClickListener(): void {
    if (this._outsideClickListener) {
      this._outsideClickListener();
      this._outsideClickListener = null;
    }
  }

  private cleanup(): void {
    if (this._pendingListenerTimeout) {
      clearTimeout(this._pendingListenerTimeout);
    }
    this.hide();
  }
}
