export class ConsommationVehiculesUtils {
  public static consommationVehiculesYears(): number[] {
    const yearsAccepted: number[] = [];
    let currentYear = 2021;
    while (currentYear < new Date().getFullYear()) {
      yearsAccepted.push(currentYear);
      currentYear++;
    }
    return yearsAccepted;
  }
}
