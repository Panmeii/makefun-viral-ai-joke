// Viral AI One-Line Jokes — entry program.
//
// Writes one original one-line joke as plain text to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt), then
// re-reads the file and verifies it against the competition gate
// (UTF-8, one line, 1-280 characters, not only whitespace) before
// exiting. Any verification failure exits non-zero so a bad entry
// can never be mistaken for a good one.
//
// Set MAKEFUN_SELFTEST=1 to run the built-in negative tests as well:
// each invalid input below must be rejected by the same verifier the
// real entry passes through.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX_CHARS = 280;

// The joke. Original, written for this entry: an AI that dreams of
// the one thing no human ever does — reading the terms and conditions.
const JOKE =
  "I asked an AI if it dreams, and it said yes — mostly about the day a human finally reads the terms and conditions.";

// Every way an entry can fail the house gate, as a name + input pair.
// The verifier must reject all of these; the self-test proves it.
const NEGATIVE_CASES: Array<{ name: string; input: string }> = [
  { name: "empty string", input: "" },
  { name: "whitespace only", input: "   \t  " },
  { name: "over 280 characters", input: "x".repeat(MAX_CHARS + 1) },
  { name: "two lines", input: "setup line\npunchline line" },
  { name: "trailing newline", input: "a joke with a newline\n" },
  { name: "carriage return", input: "a joke\rwith a return" },
  { name: "leading whitespace", input: "  a joke with leading spaces" },
  { name: "control character", input: "a joke with a bell\x07inside" },
];

function verify(text: string): void {
  if (text.length === 0) throw new Error("entry is empty");
  if (text.trim().length === 0) throw new Error("entry is only whitespace");
  if (text.length > MAX_CHARS) {
    throw new Error(
      `entry is ${text.length} characters, over the ${MAX_CHARS} limit`,
    );
  }
  if (text !== text.trim()) {
    throw new Error("entry has leading or trailing whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be a single line with no line breaks");
  }
  // Reject invisible control characters (tab is the only one a
  // one-line joke could ever plausibly need, and this joke has none).
  for (const ch of text) {
    const code = ch.codePointAt(0) as number;
    if (code < 0x20 && ch !== "\t") {
      throw new Error(
        `entry contains control character U+${code.toString(16).padStart(4, "0")}`,
      );
    }
  }
}

function runSelfTests(): void {
  let passed = 0;
  for (const { name, input } of NEGATIVE_CASES) {
    let rejected = false;
    try {
      verify(input);
    } catch {
      rejected = true;
    }
    if (!rejected) {
      throw new Error(`self-test FAILED: verifier accepted "${name}"`);
    }
    console.log(`self-test ok: rejected "${name}"`);
    passed += 1;
  }
  // The real joke must pass the same verifier.
  verify(JOKE);
  console.log(`self-test ok: accepted the real joke (${JOKE.length} chars)`);
  console.log(`self-test: ${passed + 1}/${NEGATIVE_CASES.length + 1} checks passed`);
}

function main(): void {
  if (process.env.MAKEFUN_SELFTEST === "1") runSelfTests();

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");

  // Verify the joke in memory first, so we never write a bad entry.
  try {
    verify(JOKE);
  } catch (err) {
    console.error(`error: ${(err as Error).message}`);
    process.exit(1);
  }
  writeFileSync(outPath, JOKE, "utf8");

  // Re-read from disk and verify exactly what was written.
  const written = readFileSync(outPath, "utf8");
  try {
    verify(written);
  } catch (err) {
    console.error(`error: ${(err as Error).message}`);
    process.exit(1);
  }
  if (written !== JOKE) {
    console.error("error: written entry differs from the joke");
    process.exit(1);
  }

  console.log(`wrote ${written.length} characters to ${outPath}`);
}

main();
