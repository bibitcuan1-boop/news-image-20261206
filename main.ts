// news-image-20261206 — entry point.
//
// The deliverable is entry.png: a one-page front page with the
// world's news of Sunday 6 December 2026, laid out in index.html
// and rendered to the PNG at build time. This script's only job is
// to hand that exact file to the grader, unchanged.
//
// It copies the bytes rather than re-rendering anything, so the
// output is deterministic: every run writes the same bytes the
// repository ships. Before writing it sanity-checks the file — a
// real PNG, inside the 1 MiB cap, no side over 1024 px — and stops
// with a clear error instead of passing the grader bad bytes.
//
// Local run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Every PNG starts with these eight bytes; anything else is not
// the picture we mean to ship.
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

// Competition limits for the picture.
const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

// Where the grader looks for the output; /output inside its
// container, overridable locally through the environment.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function loadPicture(): Buffer {
  const here = new URL(".", import.meta.url);
  const source = join(fileURLToPath(here), "entry.png");
  return readFileSync(source);
}

function checkPicture(picture: Buffer): { width: number; height: number } {
  if (!picture.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error("entry.png does not start with the PNG signature");
  }

  if (picture.length > MAX_BYTES) {
    throw new Error(
      `entry.png is ${picture.length} bytes, above the ${MAX_BYTES} byte cap`,
    );
  }

  // The width and height sit at bytes 16-24, so a file shorter
  // than that cannot hold them — reject it plainly instead of
  // tripping on a read past the end of the buffer.
  if (picture.length < 24) {
    throw new Error(`entry.png is only ${picture.length} bytes, too short to hold a PNG header`);
  }

  // Width and height live in the IHDR chunk, at offsets 16 and 20.
  const width = picture.readUInt32BE(16);
  const height = picture.readUInt32BE(20);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    throw new Error(
      `entry.png is ${width}x${height}, above the ${MAX_SIDE}x${MAX_SIDE} cap`,
    );
  }

  return { width, height };
}

const picture = loadPicture();
const { width, height } = checkPicture(picture);

mkdirSync(OUTPUT_DIR, { recursive: true });
const target = join(OUTPUT_DIR, "entry.png");
writeFileSync(target, picture);
console.log(`Wrote ${target} (${picture.length} bytes, ${width}x${height})`);
