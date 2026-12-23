import * as path from 'path';

export const TEST_DATA_PATH = path.resolve(__dirname, '.test-data.json');

export interface TableauPdlTestData {
  siteId: string;
  pdlIds: string[];
  pdlIdentifier: string;
}
