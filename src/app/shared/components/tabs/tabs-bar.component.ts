import {
  Component,
  computed,
  contentChildren,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { TabComponent } from '@shared/components/tabs/tab.component';

@Component({
  selector: 'actee-tabs-bar',
  templateUrl: './tabs-bar.component.html',
  styleUrl: './tabs-bar.component.less',
})
export class TabsBarComponent {
  readonly activeTabId = input<string | null>(null);
  private readonly tabsContent = contentChildren(TabComponent);
  private readonly tabListInner = viewChild.required<ElementRef>('tabListInner');

  protected readonly activeBarStyle = computed(() => {
    const tabs = this.tabsContent();
    const tertiaryVariant = tabs.some((tab) => tab.variant() === 'tertiary');
    if (tertiaryVariant) {
      return { width: '0px', opacity: '0' };
    }

    const activeTab = tabs.find((tab) => tab.active());
    if (!activeTab) return { width: '0px', opacity: '0' };

    const el = activeTab.elementRef.nativeElement as HTMLElement;
    const containerEl = this.tabListInner()?.nativeElement as HTMLElement;

    if (!el || !containerEl) return { width: '0px', opacity: '0' };

    return {
      width: `${el.offsetWidth}px`,
      left: `${el.offsetLeft}px`,
      opacity: '1',
    };
  });
}
