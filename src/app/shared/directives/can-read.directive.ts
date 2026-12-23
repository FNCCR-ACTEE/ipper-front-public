import {
  Directive,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  input,
} from '@angular/core';
import {
  PERMISSION_ACTION,
  PermissionModule,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';

/**
 * Directive structurelle qui rend son contenu uniquement si l'utilisateur courant
 * possède la permission `read` sur le module donné, pour l'OP actuellement
 * sélectionnée (ou globalement). L'opId est récupéré automatiquement depuis
 * `OpStore`.
 *
 * @example
 * ```html
 * <div *ipperCanRead="modules.GESTION_EQUIPE">
 *   Contenu visible si la lecture est autorisée
 * </div>
 * ```
 */
@Directive({
  selector: '[ipperCanRead]',
})
export class CanReadDirective {
  private readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly authStore = inject(AuthenticationStore);
  private readonly opStore = inject(OpStore);

  readonly module = input.required<PermissionModule>({ alias: 'ipperCanRead' });

  constructor() {
    effect(() => {
      const allowed = this.authStore.hasPermissions(
        this.module(),
        PERMISSION_ACTION.READ,
        this.opStore.selectedOpId(),
      );
      this.viewContainerRef.clear();
      if (allowed) {
        this.viewContainerRef.createEmbeddedView(this.templateRef);
      }
    });
  }
}
