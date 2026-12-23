import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { DrawerStackService } from '@shared/components/drawers/drawer-stack.service';

export type DrawerPosition = 'left' | 'right';
export type DrawerMode = 'push' | 'over';

const DEFAULT_WIDTH = '300px';

@Component({
  selector: 'actee-drawer',
  standalone: true,
  templateUrl: './drawer.component.html',
  styleUrls: ['./drawer.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-right]': "position()==='right'",
  },
})
export class DrawerComponent {
  private readonly stackService = inject(DrawerStackService);
  private readonly destroyRef = inject(DestroyRef);

  readonly position = input<DrawerPosition>('left');
  readonly mode = input<DrawerMode>('over');
  readonly isOpen = model<boolean>(false);
  readonly drawerWidth = input<string>(DEFAULT_WIDTH);

  private readonly registrationId = signal<string | null>(null);

  protected readonly backdropDynamicZIndex = computed(() => {
    return this.getZIndex('getBackdropZIndexById');
  });

  protected readonly dynamicZIndex = computed(() => {
    return this.getZIndex('getZIndexById');
  });

  private getZIndex(method: 'getZIndexById' | 'getBackdropZIndexById'): string | null {
    const id = this.registrationId();
    if (!id) return null;
    return this.stackService[method](id);
  }

  protected readonly getTranslationX = computed(() => {
    const isOpened = this.isOpen();
    const drawerWidth = this.drawerWidth();
    const position = this.position();

    if (position === 'left' && isOpened) {
      return `translateX(${drawerWidth})`;
    }
    if (position === 'right' && isOpened) {
      return `translateX(calc(-100%))`;
    }
    return `translateX(0)`;
  });

  protected readonly getPosition = computed(() => {
    const drawerWidth = this.drawerWidth();
    const position = this.position();
    const positionSize = `calc(${drawerWidth} * -1)`;

    return position === 'left' ? `left: ${positionSize}` : `right: ${positionSize}`;
  });

  constructor() {
    afterRenderEffect(() => {
      const open = this.isOpen();
      const mode = this.mode();

      if (mode === 'over') {
        if (open) {
          this.registerWithStack();
        } else {
          this.unregisterFromStack();
        }
      }
    });

    this.destroyRef.onDestroy(() => {
      this.unregisterFromStack();
    });
  }

  closeOverDrawer(): void {
    if (this.mode() === 'over') {
      this.isOpen.set(false);
    }
  }

  onBackdropClick(): void {
    this.stackService.closeTopDrawer();
  }

  private registerWithStack(): void {
    if (!this.registrationId()) {
      const reg = this.stackService.register(() => this.isOpen.set(false));
      this.registrationId.set(reg.id);
    }
  }

  private unregisterFromStack(): void {
    const id = this.registrationId();
    if (id) {
      this.stackService.unregister(id);
      this.registrationId.set(null);
    }
  }
}
