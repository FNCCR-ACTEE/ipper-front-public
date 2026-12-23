import {
  computed,
  Directive,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  Type,
} from '@angular/core';
import { PopoverService } from '@shared/components/popover/popover.service';
import { ElementPosition } from '@shared/tools/element-positionning';

@Directive({
  selector: '[ipperPopover]',
  host: {
    '(click)': 'onMouseClick($event)',
  },
})
export class PopoverDirective {
  popover = input.required<Type<unknown>>({ alias: 'ipperPopover' });
  position = input<ElementPosition>();
  data = input<unknown>();
  ipperPopoverData = input<unknown>();
  clicked = output<unknown>();

  private readonly _service = inject(PopoverService);
  private readonly _injector = inject(Injector);
  private readonly _el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly _opened = computed(() => this._service.openedTarget() === this._el);

  onMouseClick(e: MouseEvent): void {
    e.stopImmediatePropagation();
    e.stopPropagation();

    if (this._opened()) {
      this._service.close();
      return;
    }

    this._service.open({
      component: this.popover(),
      targetBoundingRect: this._el.getBoundingClientRect(),
      target: this._el,
      position: this.position(),
      data: this.ipperPopoverData() ?? this.data(),
      injector: this._injector,
      onEmit: (value: unknown) => {
        this.clicked.emit(value);
        this._service.close();
      },
    });
  }
}
