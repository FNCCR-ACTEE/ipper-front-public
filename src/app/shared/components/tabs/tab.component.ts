import {
  Component,
  ElementRef,
  inject,
  input,
  model,
  ViewEncapsulation,
} from '@angular/core';

@Component({
  selector: 'actee-tab',
  template: `
    <a
      class="actee-tab-nav-item"
      data-testid="tab-link"
      tabindex="0"
      [class.tertiary]="variant() === 'tertiary'"
      [class.active]="active()"
      (click)="onClick()"
      (keyup.enter)="onKeyup($event)"
      ><ng-content></ng-content
    ></a>
  `,
  host: {
    class: 'actee-tab',
  },
  styleUrl: './tab.component.less',
  encapsulation: ViewEncapsulation.None,
})
export class TabComponent {
  public readonly active = model.required<boolean>();
  public readonly variant = input<'primary' | 'secondary' | 'tertiary'>('primary');
  readonly elementRef = inject(ElementRef);

  protected onClick(): void {
    this.active.set(true);
  }

  protected onKeyup(event: Event): void {
    this.active.set(true);
    event.stopPropagation();
  }
}
