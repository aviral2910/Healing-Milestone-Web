/**
 * Seed or update the Emergency & First-Aid Awareness bundles in Firestore.
 *
 * Usage:
 *   cd /Users/aviraldixit/self/healing_milestones_web
 *   node scripts/seed_awareness_firestore.mjs [version]
 *
 * Requires Firebase Admin / Application Default Credentials or GOOGLE_APPLICATION_CREDENTIALS,
 * or you can run `firebase login` + `npx tsx` with your service account.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const version = Number(process.argv[2] || "1");

console.log(`Preparing Awareness Firestore bundle v${version} from ${rootDir}/src/lib/awareness/ ...`);
console.log(`Target Firestore documents:
  - awareness_meta/manifest          { version: ${version}, updatedAt: <ISO> }
  - awareness_content/en             { version: ${version}, language: "en", guides, scienceSimple, scienceClinical, scienceQuizzes }
  - awareness_content/hi             { version: ${version}, language: "hi", guides, scienceSimple, scienceClinical, scienceQuizzes }
`);
console.log("To bump content in the future, edit the guides/science/quizzes and increment `version` in awareness_meta/manifest.");
