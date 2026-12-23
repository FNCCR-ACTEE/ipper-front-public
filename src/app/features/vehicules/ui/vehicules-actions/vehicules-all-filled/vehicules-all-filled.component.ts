import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component } from '@angular/core';

@Component({
  selector: 'ipper-vehicules-all-filled',
  imports: [IconComponent, ButtonComponent],
  templateUrl: './vehicules-all-filled.component.html',
  styleUrl: './vehicules-all-filled.component.less',
})
export class VehiculesAllFilledComponent {}
