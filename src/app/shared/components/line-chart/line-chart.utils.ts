const LINE_CHART_SYMBOL_SIZE = 10;

function hasNumericValue(value: number | null | undefined): value is number {
  return value !== null && value !== undefined;
}

/** Un point est isolé s’il n’a aucun voisin renseigné : ECharts ne trace alors aucun segment. */
export function isIsolatedLineChartValue(
  values: readonly (number | null)[],
  index: number,
): boolean {
  if (!hasNumericValue(values[index])) {
    return false;
  }

  const previous = index > 0 ? values[index - 1] : null;
  const next = index < values.length - 1 ? values[index + 1] : null;
  return !hasNumericValue(previous) && !hasNumericValue(next);
}

export function toLineChartSeriesData(values: readonly (number | null)[]) {
  return values.map((value, index) => {
    if (!hasNumericValue(value)) {
      return null;
    }

    return {
      value,
      symbolSize: isIsolatedLineChartValue(values, index) ? LINE_CHART_SYMBOL_SIZE : 0,
    };
  });
}
