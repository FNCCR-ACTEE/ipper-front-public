import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  ViewEncapsulation,
} from '@angular/core';

/**
 * Switch Directive (Figma: status-switch-button)
 *
 * Pill-shaped two-option control applied to a native `<fieldset>` that contains one `<legend>`
 * and exactly two `<input type="radio">`. Content is projected as-is (no wrapper): the host gets the
 * `actee-switch` class and its styles are only loaded once the switch is used.
 * Value, `name`, `checked`, `disabled` and keyboard navigation stay native.
 *
 * Colors can be customized with the `--actee-switch-*` CSS variables.
 *
 * @example
 * ```html
 * <fieldset acteeSwitch>
 *   <legend class="actee-sr-only">Mode</legend>
 *   <label><input type="radio" name="mode" value="read" checked /> Read</label>
 *   <label><input type="radio" name="mode" value="edit" /> Edit</label>
 * </fieldset>
 * ```
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector -- attribute selector on a native <fieldset>
  selector: 'fieldset[acteeSwitch]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // None required: projected content carries the parent's _ngcontent attribute,
  // not this component's, so Emulated encapsulation would silently drop all child rules.
  encapsulation: ViewEncapsulation.None,
  host: { class: 'actee-switch' },
  template: '<ng-content/>',
  styleUrls: ['./switch.directive.less'],
})
export class SwitchDirective {
  private readonly _el = inject<ElementRef<HTMLFieldSetElement>>(ElementRef);

  constructor() {
    if (typeof ngDevMode === 'undefined' || ngDevMode) {
      afterNextRender(() => this._checkStructure());
    }
  }

  private _checkStructure(): void {
    const fieldset = this._el.nativeElement;
    if (!fieldset.querySelector(':scope > legend')) {
      console.warn(
        '[acteeSwitch] expects a <legend> as a direct child of the <fieldset>.',
      );
    }
    const radioCount = fieldset.querySelectorAll('input[type="radio"]').length;
    if (radioCount !== 2) {
      console.warn(
        `[acteeSwitch] expects exactly 2 <input type="radio">, got ${radioCount}.`,
      );
    }
  }
}
