import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const outputUrl = new URL("../data/champions/champion-timings.v1.json", import.meta.url);
const visualUrl = new URL("../assets/simulation/champions.json", import.meta.url);
const outputPath = fileURLToPath(outputUrl);

if (existsSync(outputPath)) {
  console.log("[champion-timings] existing canonical dataset preserved");
  process.exit(0);
}

const visual = JSON.parse(readFileSync(fileURLToPath(visualUrl), "utf8"));
const roles = visual?.data?.roles;
if (!roles || typeof roles !== "object" || Array.isArray(roles)) {
  throw new Error("[champion-timings] visual champion catalog has no roles map");
}

const today = new Date().toISOString().slice(0, 10);
const sourceId = "visual-catalog";
const data = Object.fromEntries(
  Object.entries(roles).map(([championId, championRoles]) => [
    championId,
    {
      champion_id: championId,
      roles: championRoles,
      timing: "Unknown",
      status: "unknown",
      confidence: "low",
      scope: "role-invariant",
      evidence: "Timing is unknown; no timing classification is asserted. Any future classification must be derived and is not an official Riot designation.",
      source_basis: [sourceId],
      review_flags: ["timing_unverified", "generated_build_fallback"],
      last_verified: today,
    },
  ]),
);

// Keep the two DDragon-only champions expected by the timing dataset contract.
for (const [championId, championRoles] of Object.entries({ Heimerdinger: ["Mid", "Support"], Quinn: ["Top"] })) {
  data[championId] = {
    champion_id: championId,
    roles: championRoles,
    timing: "Unknown",
    status: "unknown",
    confidence: "low",
    scope: "role-invariant",
    evidence: "Timing is unknown; no timing classification is asserted. Any future classification must be derived and is not an official Riot designation.",
    source_basis: [sourceId],
    review_flags: ["timing_unverified", "generated_build_fallback", "ddragon_only_champion"],
    last_verified: today,
  };
}

const dataset = {
  schemaVersion: 2,
  dataset: "champion-timings",
  defaultTiming: "Unknown",
  catalog: {
    game_patch: "not-recorded",
    ddragon_version: "not-recorded",
    captured_at: visual.extracted_at ?? today,
  },
  methodology: {
    classification: "All timings are Unknown. Any future timing claims must be derived and are not an official Riot classification.",
    note: "Build fallback generated only when the canonical data submodule does not provide this dataset. It intentionally makes no Early/Mid/Late claims.",
  },
  sources: [
    {
      id: sourceId,
      url: "https://github.com/MarQ34/OLManager/blob/feature/android-vertical-foundation/assets/simulation/champions.json",
      description: "Existing visual catalog used only for champion IDs and role labels; it is not evidence for timing classifications.",
    },
  ],
  data,
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(dataset, null, 2)}\n`);
console.log(`[champion-timings] generated safe Unknown fallback for ${Object.keys(data).length} visual champions`);
