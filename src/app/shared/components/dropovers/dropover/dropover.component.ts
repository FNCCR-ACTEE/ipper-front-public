import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
  output,
} from '@angular/core';

import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { Subject, debounceTime, map, merge, scan } from 'rxjs';
import { OverlayStackService } from '@shared/services/overlay-stack.service';
import { normalizeString } from '@shared/tools/string.utils';

const TYPEAHEAD_RESET_DELAY_MS = 800;

/**
 * @deprecated Use the PopoverDirective with the ListboxComponent instead
 */
@Component({
  selector: 'actee-dropover',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'actee-dropover',
    '(keydown)': 'handleKeyDown($event)',
  },
  templateUrl: './dropover.component.html',
  styleUrls: ['./dropover.component.less'],
})
export class DropoverComponent {
  private readonly elementRef = inject(ElementRef);
  private readonly overlayStack = inject(OverlayStackService);
  readonly autoFocus = input(false, { transform: booleanAttribute });
  readonly maxHeight = input<number>();
  readonly closed = output<void>();

  private readonly normalizedTypedChar$ = new Subject<string>();

  private readonly resetQuery$ = this.normalizedTypedChar$.pipe(
    debounceTime(TYPEAHEAD_RESET_DELAY_MS),
    map(() => ''),
  );

  private readonly searchQuery$ = merge(this.normalizedTypedChar$, this.resetQuery$).pipe(
    scan((acc, value) => (value === '' ? '' : acc + value), ''),
  );

  protected readonly searchQuery = toSignal(this.searchQuery$, { initialValue: '' });

  constructor() {
    const destroyRef = inject(DestroyRef);

    const handle = this.overlayStack.register(() => this.closed.emit(), {
      clickOutsideElement: this.elementRef.nativeElement,
    });
    destroyRef.onDestroy(() => handle.unregister());

    // focus sur le premier élément de la liste à l'ouverture de celle-ci
    afterNextRender(() => {
      if (this.autoFocus()) {
        this.focusFirstItem();
      }
    });

    afterRenderEffect({
      write: () => {
        const query = this.searchQuery();
        if (!query) return;

        const focusableItems = this.getFocusableItems();
        const matchingItem = focusableItems.find((item) => {
          const label = normalizeString(item.textContent?.trim() || '');
          return label.startsWith(query);
        });

        if (matchingItem) {
          matchingItem.focus();
        }
      },
    });
  }

  /**
   * Gestion de la navigation clavier
   */
  protected handleKeyDown(event: KeyboardEvent): void {
    const focusableItems = this.getFocusableItems();
    const currentIndex = focusableItems.indexOf(document.activeElement as HTMLElement);

    switch (event.key) {
      case 'Tab':
        event.preventDefault();
        this.handleTabNavigation(event.shiftKey, focusableItems, currentIndex);
        break;

      case 'ArrowDown':
        event.preventDefault();
        this.focusNextItem(focusableItems, currentIndex);
        break;

      case 'ArrowUp':
        event.preventDefault();
        this.focusPreviousItem(focusableItems, currentIndex);
        break;

      default:
        this.handleTypeahead(event.key);
        break;
    }
  }

  /**
   * Gestion de la recherche par frappe (typeahead)
   * Émet le caractère normalisé pour la recherche
   */
  private handleTypeahead(key: string): void {
    // N'accepter que les caractères imprimables (lettres, chiffres, caractères accentués)
    if (key.length !== 1 || !key.match(/[\p{L}\p{N}]/u)) {
      return;
    }

    this.normalizedTypedChar$.next(normalizeString(key));
  }

  /**
   * Retourne la liste de tous les éléments focusable contenu par le dropover
   */
  private getFocusableItems(): HTMLElement[] {
    const container = this.elementRef.nativeElement;
    const selector =
      'button:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])';
    return Array.from(container.querySelectorAll(selector));
  }

  /**
   * Focus sur le premier élément
   */
  private focusFirstItem(): void {
    const focusableItems = this.getFocusableItems();
    if (focusableItems.length > 0) {
      focusableItems[0].focus();
    }
  }

  /**
   * Gère la navigation par tab en boucle (focus trap)
   */
  private handleTabNavigation(
    shiftKey: boolean,
    focusableItems: HTMLElement[],
    currentIndex: number,
  ): void {
    if (focusableItems.length === 0) return;

    if (shiftKey) {
      // Shift+Tab: focus l'item précédent
      this.focusPreviousItem(focusableItems, currentIndex);
    } else {
      // Tab: focus l'item suivant
      this.focusNextItem(focusableItems, currentIndex);
    }
  }

  /**
   * Focus sur l'élément suivant de liste. Si on est au dernier, on focus le premier.
   */
  private focusNextItem(focusableItems: HTMLElement[], currentIndex: number): void {
    if (focusableItems.length === 0) return;
    const nextIndex = currentIndex >= focusableItems.length - 1 ? 0 : currentIndex + 1;
    focusableItems[nextIndex].focus();
  }

  /**
   * Focus sur le précédent élément de liste. Si on est au premier, on focus le dernier.
   */
  private focusPreviousItem(focusableItems: HTMLElement[], currentIndex: number): void {
    if (focusableItems.length === 0) return;
    const previousIndex =
      currentIndex <= 0 ? focusableItems.length - 1 : currentIndex - 1;
    focusableItems[previousIndex].focus();
  }
}
