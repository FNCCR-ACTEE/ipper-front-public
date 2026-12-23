import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'ipper-tunnel',
  templateUrl: './tunnel.component.html',
  styleUrl: './tunnel.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TunnelComponent {}
