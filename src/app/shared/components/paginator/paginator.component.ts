import { ChangeDetectionStrategy, Component, computed, model } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'actee-paginator',
  imports: [IconComponent, ButtonComponent],
  templateUrl: './paginator.component.html',
  styleUrl: './paginator.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActeePaginatorComponent {
  // Models pour communication bidirectionnelle avec le parent
  readonly length = model<number>(0);
  readonly pageSize = model<number>(10);
  readonly pageIndex = model<number>(0);

  readonly totalPages = computed(() => Math.ceil(this.length() / this.pageSize()) || 1);
  readonly shouldShow = computed(() => this.totalPages() > 1);
  readonly hasPreviousPage = computed(() => this.pageIndex() > 0);
  readonly hasNextPage = computed(() => this.pageIndex() < this.totalPages() - 1);
  // Pages visibles (fenêtre glissante)
  readonly visiblePages = computed(() => this._calculateVisiblePages());

  previousPage(): void {
    if (this.hasPreviousPage()) {
      this.pageIndex.update((i) => i - 1);
    }
  }

  nextPage(): void {
    if (this.hasNextPage()) {
      this.pageIndex.update((i) => i + 1);
    }
  }

  goToPage(index: number): void {
    if (index >= 0 && index < this.totalPages()) {
      this.pageIndex.set(index);
    }
  }

  private _calculateVisiblePages(): (number | '...')[] {
    const total = this.totalPages();
    const current = this.pageIndex() + 1; // 1-based pour l'affichage
    const result: (number | '...')[] = [];

    // Cas simple : 5 pages ou moins → tout afficher
    if (total <= 5) {
      for (let i = 1; i <= total; i++) {
        result.push(i);
      }
      return result;
    }

    // Toujours afficher la première page
    result.push(1);

    // Calculer la fenêtre [windowStart, windowEnd] autour de current
    // Fenêtre de base : 3 pages (current-1, current, current+1)
    let windowStart = Math.max(2, current - 1);
    let windowEnd = Math.min(total - 1, current + 1);

    // Si la fenêtre est au début, étendre vers la droite pour avoir 3 pages
    if (windowStart === 2) {
      windowEnd = Math.max(windowEnd, Math.min(4, total - 1));
    }

    // Si la fenêtre est à la fin, étendre vers la gauche pour avoir 3 pages
    if (windowEnd === total - 1) {
      windowStart = Math.min(windowStart, Math.max(2, total - 3));
    }

    // Calculer les gaps (nombre de pages manquantes)
    const leftGap = windowStart - 2; // Nombre de pages entre 1 et windowStart (exclus)
    const rightGap = total - 1 - windowEnd; // Nombre de pages entre windowEnd et total (exclus)

    // Déterminer si on doit montrer toutes les pages (sans ellipsis)
    // Conditions:
    // 1. Les deux gaps sont petits (somme <= 2)
    // 2. On est au milieu (pas aux extrémités)
    const totalGap = leftGap + rightGap;
    // On est au milieu si:
    // - Les deux gaps > 0, OU
    // - Un gap = 0 mais on n'est pas aux bords (current > 2 et current < total - 1)
    const atLeftEdge = current <= 2;
    const atRightEdge = current >= total - 1;
    const isMiddle =
      (leftGap > 0 && rightGap > 0) || (totalGap <= 1 && !atLeftEdge && !atRightEdge);

    if (totalGap <= 2 && isMiddle) {
      // Montrer toutes les pages du milieu
      for (let i = 2; i < total; i++) {
        result.push(i);
      }
      result.push(total);
      return result;
    }

    // Gestion du gap à gauche
    // Gap = 0 : rien à ajouter
    // Gap = 1 et rightGap > 1 : afficher le numéro (fenêtre décalée à droite)
    // Gap > 1 ou (gap = 1 et rightGap <= 1) : afficher "..."
    if (leftGap === 0) {
      // Pas de gap
    } else if (leftGap === 1 && rightGap > 1) {
      result.push(2);
    } else {
      result.push('...');
    }

    // Ajouter la fenêtre
    for (let i = windowStart; i <= windowEnd; i++) {
      result.push(i);
    }

    // Gestion du gap à droite
    // Gap = 0 : rien à ajouter
    // Gap = 1 et leftGap > 1 : afficher le numéro (fenêtre décalée à gauche)
    // Gap > 1 ou (gap = 1 et leftGap <= 1) : afficher "..."
    if (rightGap === 0) {
      // Pas de gap
    } else if (rightGap === 1 && leftGap > 1) {
      result.push(total - 1);
    } else {
      result.push('...');
    }

    // Toujours afficher la dernière page
    result.push(total);

    return result;
  }
}
