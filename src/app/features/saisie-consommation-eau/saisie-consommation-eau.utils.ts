const YEAR_LIST_FORMATTER = new Intl.ListFormat('fr');

export function saisieSuccessMessage(years: readonly number[]): string {
  const yearList = YEAR_LIST_FORMATTER.format(years.map(String));
  return years.length > 1
    ? `Les consommations ${yearList} ont été ajoutées avec succès.`
    : `La consommation ${yearList} a été ajoutée avec succès.`;
}
