import {
  CREATE_PDL_ECLAIRAGE_PUBLIC_TUNNEL_STEPS,
  CREATE_PDL_TUNNEL_STEPS,
  createPdlTunnelSteps,
} from './create-pdl-tunnel-steps.constants';

describe('createPdlTunnelSteps', () => {
  it('should list the four steps of a sites and buildings PDL', () => {
    expect(createPdlTunnelSteps('sites_batiments')).toBe(CREATE_PDL_TUNNEL_STEPS);
    expect(CREATE_PDL_TUNNEL_STEPS.map((step) => step.label)).toEqual([
      'Type d’énergie',
      'Point de livraison',
      'Rattachement',
      'Répartition',
    ]);
  });

  it('should list the four steps while the rattachement is not chosen yet', () => {
    expect(createPdlTunnelSteps(null)).toBe(CREATE_PDL_TUNNEL_STEPS);
  });

  it('should list three steps without Répartition for a public lighting PDL', () => {
    expect(createPdlTunnelSteps('armoire_eclairage')).toBe(
      CREATE_PDL_ECLAIRAGE_PUBLIC_TUNNEL_STEPS,
    );
    expect(CREATE_PDL_ECLAIRAGE_PUBLIC_TUNNEL_STEPS.map((step) => step.label)).toEqual([
      'Type d’énergie',
      'Point de livraison',
      'Rattachement',
    ]);
  });
});
