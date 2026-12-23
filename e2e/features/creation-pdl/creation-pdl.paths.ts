import * as path from 'path';

export const TEST_DATA_PATH = path.resolve(__dirname, '.test-data.json');

export interface CreationPdlEntry {
  pdlId: string;
}

export interface CreationPdlTestData {
  siteId: string;
  pdls: CreationPdlEntry[];
  existingPdl: { pdlId: string; pdlIdentifier: string; energyType: string };
}
