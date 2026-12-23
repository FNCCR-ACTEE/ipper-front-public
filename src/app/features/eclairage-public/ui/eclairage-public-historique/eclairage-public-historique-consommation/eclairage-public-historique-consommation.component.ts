import { Component, input } from '@angular/core';
import { ConsommationEclairagePublic } from '@domains/consommation-eclairage-public/consommation-eclairage-public.models';
import { EclairagePublicConsommationComponent } from '@features/eclairage-public/ui/eclairage-public-historique/eclairage-public-consommation/eclairage-public-consommation.component';

@Component({
  selector: 'ipper-eclairage-public-historique-consommation',
  imports: [EclairagePublicConsommationComponent],
  templateUrl: './eclairage-public-historique-consommation.component.html',
  styleUrl: './eclairage-public-historique-consommation.component.less',
})
export class EclairagePublicHistoriqueConsommationComponent {
  public readonly consommation = input<ConsommationEclairagePublic | null>();
}
