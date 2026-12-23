import { Component } from '@angular/core';
import { FirstConnectionTunnelComponent } from '@features/first-connection/ui/first-connection-tunnel.component';
import { VerifDroitsFormService } from '@features/first-connection/verif-droit.form';

@Component({
  selector: 'ipper-first-connection',
  imports: [FirstConnectionTunnelComponent],
  providers: [VerifDroitsFormService],
  templateUrl: './first-connection.page.html',
  styleUrl: './first-connection.page.less',
})
export class FirstConnectionPage {}
