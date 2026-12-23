export const dashboardKpisExpected = {
  labels: {
    surfaceTotale: 'Surface totale',
    sitesAuTotal: 'Sites au total',
    pointsDeLivraison: 'Points de livraison',
  },
  expectedValues: {
    surfaceTotaleParts: ['712 179 ', '712 179 ', 'm²'] as const,
    surfaceTotaleFormatted: '712 179  712 179  m²',
    sitesAuTotal: '113',
    pointsDeLivraison: '191',
  },
} as const;
