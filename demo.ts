import { db } from "@/db";
import { gates } from "@/db/schema";
import type { Status } from "@/lib/model";

type Example = [string, string, string, string, string, string, number, number, Status, number];
const examples: Example[] = [
  ["hoodi", "Hoodi Railway Gate", "LC 132", "Hoodi", "Bengaluru", "Karnataka", 12.9946, 77.7108, "open", 2],
  ["channasandra", "Channasandra Railway Gate", "LC 138", "Channasandra", "Bengaluru", "Karnataka", 13.0226, 77.6651, "closed", 1],
  ["whitefield", "Whitefield Level Crossing", "LC 125", "Whitefield", "Bengaluru", "Karnataka", 13.0002, 77.7611, "likely", 4],
  ["carmelaram", "Carmelaram Railway Gate", "LC 111", "Carmelaram", "Bengaluru", "Karnataka", 12.9057, 77.6975, "unknown", 0],
  ["yelahanka", "Yelahanka Railway Gate", "LC 35", "Yelahanka", "Bengaluru", "Karnataka", 13.101, 77.5973, "open", 5],
  ["kengeri", "Kengeri Level Crossing", "LC 10", "Kengeri", "Bengaluru", "Karnataka", 12.922, 77.4807, "closed", 3],
  ["avadi", "Avadi Level Crossing", "LC 21", "Avadi", "Chennai", "Tamil Nadu", 13.1174, 80.1017, "open", 2],
  ["hadapsar", "Hadapsar Railway Gate", "LC 5", "Hadapsar", "Pune", "Maharashtra", 18.5281, 73.9356, "likely", 3],
  ["maninagar", "Maninagar Railway Crossing", "LC 4", "Maninagar", "Ahmedabad", "Gujarat", 22.9974, 72.6131, "closed", 2],
  ["shakur-basti", "Shakur Basti Railway Gate", "LC 11", "Shakur Basti", "New Delhi", "Delhi", 28.6812, 77.1342, "unknown", 0],
  ["sodepur", "Sodepur Railway Gate", "LC 16", "Sodepur", "Kolkata", "West Bengal", 22.701, 88.3913, "open", 5],
  ["falaknuma", "Falaknuma Railway Gate", "LC 28", "Falaknuma", "Hyderabad", "Telangana", 17.332, 78.473, "unknown", 0],
  ["nemom", "Nemom Level Crossing", "LC 73", "Nemom", "Thiruvananthapuram", "Kerala", 8.446, 76.9902, "closed", 3],
];

let seeding: Promise<unknown> | undefined;
export function ensureDemoDirectory() {
  if (!seeding) {
    seeding = db.insert(gates).values(examples.map((row, rank) => {
      const [id, name, code, locality, city, state, latitude, longitude, demoStatus, demoAge] = row;
      return { id: `demo-${id}`, name, code, locality, city, state, latitude, longitude, demo: true, demoStatus, demoAge, rank };
    })).onConflictDoNothing().then(() => undefined).catch((error) => { seeding = undefined; throw error; });
  }
  return seeding;
}
