import { InputComponent } from '@shared/components/forms/input/input.component';
import { TextareaInputComponent } from '@shared/components/forms/textarea-input/textarea-input.component';
import {
  AllowedPatternDirective,
  InputMaxLengthDirective,
  InputMinLengthDirective,
  InputStateDirective,
  TypeInputDirective,
} from '@shared/components/forms/directives/input.directives';

export const InputModule = [
  InputComponent,
  TextareaInputComponent,
  InputMaxLengthDirective,
  InputMinLengthDirective,
  InputStateDirective,
  TypeInputDirective,
  AllowedPatternDirective,
] as const;
