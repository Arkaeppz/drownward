// DROWNWARD hand-in: copy game/ + screenshots/ beside this file to the
// output directory and write the judge dossier with the kit library.
// Paths resolve from this module, never the working directory, so the
// grader can run it from anywhere. MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));

// DROWNWARD's own hand-in audit, written for this entry: the keeper's
// ledger line. One lock opened raises the flood one foot, so the audit
// counts the three locks and the four judge shots before signing off.
const drownwardLocks = ["brass", "iron", "silver"] as const;
const drownwardShots = [
  "1-cover.jpg",
  "2-keypad-clue.jpg",
  "3-inventory-dial.jpg",
  "4-ending-ledger.jpg",
] as const;
function auditDrownwardHandIn(outputDir: string): string {
  const missingShots = drownwardShots.filter(
    (shot) => !existsSync(join(outputDir, "screenshots", shot)),
  );
  if (missingShots.length > 0) {
    throw new Error(
      `DROWNWARD hand-in incomplete, missing shots: ${missingShots.join(", ")}`,
    );
  }
  const floodFeet = drownwardLocks.length;
  return [
    `locks=${drownwardLocks.join("+")}`,
    `flood=${floodFeet}ft-if-all-open`,
    `shots=${drownwardShots.length}/${drownwardShots.length}`,
    "keypad-drowns-at=2ft",
    "pump-cost=90s",
  ].join(" ");
}
console.log(`DROWNWARD handed in -> ${out} (${auditDrownwardHandIn(out)})`);
