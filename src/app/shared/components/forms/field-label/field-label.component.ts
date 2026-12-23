import { _IdGenerator } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  contentChild,
  inject,
  input,
} from '@angular/core';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';

/**
 * Field label atom component with optional description projected via content projection.
 * Based on Figma's FieldLabelWithDescription component.
 * Displays a bold label with an optional descriptive text below.
 *
 * The description is projected using {@link FieldDescriptionDirective}. Import that
 * directive in the consumer component to use any of its selectors:
 * `actee-field-description`, `[acteeFieldDescription]`, or `[slot="actee-field-description"]`.
 *
 * @example
 * ```html
 * <actee-field-label [label]="'Votre profil n\'est lié à aucune action'">
 *   <span acteeFieldDescription>Créez votre première action dès maintenant</span>
 * </actee-field-label>
 * ```
 */
@Component({
  selector: 'actee-field-label',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './field-label.component.html',
  styleUrls: ['./field-label.component.less'],
})
export class FieldLabelComponent {
  readonly labelId = input(inject(_IdGenerator).getId('field-label'));
  readonly label = input.required<string>();
  readonly inputId = input<string>();
  readonly align = input<'left' | 'center' | 'right'>('left');
  readonly size = input<'medium' | 'small'>('medium');
  readonly state = input<'default' | 'success' | 'error'>('default');
  readonly required = input(false, { transform: booleanAttribute });

  protected readonly hasDescription = contentChild(FieldDescriptionDirective);
}
