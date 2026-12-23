import { Component, input } from '@angular/core';

@Component({
  selector: 'ipper-page-header',
  imports: [],
  templateUrl: './page-header.component.html',
  styleUrl: './page-header.component.less',
})
export class PageHeaderComponent {
  title = input<string>();
}
