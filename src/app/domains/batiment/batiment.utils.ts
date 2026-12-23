import { formatDateWithoutTime } from '@shared/tools/tools';
import { Batiment, BatimentListPerSite, BatimentListPerSiteMap } from './batiment.model';

export class BatimentUtils {
  public static mergeBatiment(
    existing: Batiment | undefined,
    incoming: Batiment,
  ): Batiment {
    return { ...existing, ...incoming, emprise: incoming.emprise ?? existing?.emprise };
  }

  public static mergeBatimentList(
    existing: BatimentListPerSite | undefined,
    incoming: BatimentListPerSite,
  ): BatimentListPerSite {
    const existingById = new Map(
      existing?.batiments.map((batiment) => [batiment.id, batiment]),
    );
    return {
      id: incoming.id,
      batiments: incoming.batiments.map((batiment) =>
        BatimentUtils.mergeBatiment(existingById.get(batiment.id), batiment),
      ),
    };
  }

  public static replaceBatiment(
    list: BatimentListPerSite,
    batiment: Batiment,
  ): BatimentListPerSite {
    return {
      ...list,
      batiments: list.batiments.map((current) =>
        current.id === batiment.id
          ? BatimentUtils.mergeBatiment(current, batiment)
          : current,
      ),
    };
  }

  public static setSiteBatiments(
    entityMap: BatimentListPerSiteMap,
    list: BatimentListPerSite,
  ): BatimentListPerSiteMap {
    return { ...entityMap, [list.id]: list };
  }

  public static otherBatimentNames(batiments: Batiment[], excludedId: string): string[] {
    return batiments
      .filter((batiment) => batiment.id !== excludedId)
      .map((batiment) => batiment.nom);
  }

  public static mergeAllBatiments(
    entityMap: BatimentListPerSiteMap,
    lists: BatimentListPerSite[],
  ): BatimentListPerSiteMap {
    return lists.reduce(
      (map, list) => ({
        ...map,
        [list.id]: BatimentUtils.mergeBatimentList(map[list.id], list),
      }),
      entityMap,
    );
  }

  private static toApiDate(date: Date | null): string | null {
    return date ? formatDateWithoutTime(date) : null;
  }
}
