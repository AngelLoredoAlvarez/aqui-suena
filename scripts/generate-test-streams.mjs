// Generates or remuxes the temporary dev test-stream fixtures with faststart (moov before mdat).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegStaticPath from "ffmpeg-static";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const defaultDir = path.join(repoRoot, "apps/web/public/test-streams");
const ffmpegBinary = ffmpegStaticPath || "ffmpeg";

const FIXTURE_DURATION_SECONDS = 60;

const AAC_OUTPUT = [
  "-ac",
  "1",
  "-ar",
  "44100",
  "-c:a",
  "aac",
  "-b:a",
  "64k",
  "-movflags",
  "+faststart",
  "-map_metadata",
  "-1",
];

// up-beat major arpeggio (C4 E4 G4 C5), one note every 250 ms.
const POP_SOURCE = `aevalsrc=0.25*sin(2*PI*t*if(lt(mod(t\\,1)\\,0.25)\\,261.63\\,if(lt(mod(t\\,1)\\,0.5)\\,329.63\\,if(lt(mod(t\\,1)\\,0.75)\\,392\\,523.25)))):s=44100:d=${FIXTURE_DURATION_SECONDS}`;

// slow low major motif (C3 E3 G3 C4), one note per second.
const NIGHT_SOURCE = `aevalsrc=0.25*sin(2*PI*t*if(lt(mod(t\\,4)\\,1)\\,130.81\\,if(lt(mod(t\\,4)\\,2)\\,164.81\\,if(lt(mod(t\\,4)\\,3)\\,196\\,261.63)))):s=44100:d=${FIXTURE_DURATION_SECONDS}`;

// repeating ~2 s jingle (C5 D5 E5) with short gaps, no speech.
const FOCUS_SOURCE = `aevalsrc=0.25*sin(2*PI*t*if(lt(mod(t\\,2)\\,0.4)\\,523.25\\,if(between(mod(t\\,2)\\,0.5\\,0.9)\\,587.33\\,if(between(mod(t\\,2)\\,1\\,1.4)\\,659.25\\,0)))):s=44100:d=${FIXTURE_DURATION_SECONDS}`;

export const FIXTURES = [
  { file: "aqui-suena-focus.m4a", source: FOCUS_SOURCE },
  { file: "aqui-suena-night.m4a", source: NIGHT_SOURCE },
  { file: "aqui-suena-pop.m4a", source: POP_SOURCE },
];

function boxType(buffer, offset) {
  return buffer.toString("ascii", offset + 4, offset + 8);
}

function boxSize(buffer, offset) {
  const size = buffer.readUInt32BE(offset);

  if (size === 1 && offset + 16 <= buffer.length) {
    return Number(buffer.readBigUInt64BE(offset + 8));
  }

  return size;
}

export function isFaststart(buffer) {
  let offset = 0;

  while (offset + 8 <= buffer.length) {
    const type = boxType(buffer, offset);
    const size = boxSize(buffer, offset);

    if (type === "moov") return true;
    if (type === "mdat") return false;
    if (size < 8) return false;

    offset += size === 0 ? buffer.length : size;
  }

  return false;
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegBinary, ["-v", "error", "-y", ...args], { stdio: "inherit" });

    child.on("error", (error) => {
      if (error.code === "ENOENT") {
        reject(new Error("ffmpeg is required to generate the test streams but was not found."));
        return;
      }

      reject(error);
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
}

export async function generateTestStreams(directory, { force = false } = {}) {
  mkdirSync(directory, { recursive: true });

  const tasks = FIXTURES.map(async ({ file, source }) => {
    const target = path.join(directory, file);
    const temp = `${target}.tmp.m4a`;

    if (!force && existsSync(target) && isFaststart(readFileSync(target))) {
      return { file, status: "already-faststart" };
    }

    const remux = !force && existsSync(target);

    try {
      if (remux) {
        await runFfmpeg(["-i", target, "-c", "copy", "-movflags", "+faststart", temp]);
      } else {
        await runFfmpeg(["-f", "lavfi", "-i", source, ...AAC_OUTPUT, temp]);
      }

      renameSync(temp, target);
      return { file, status: remux ? "remuxed" : "generated" };
    } catch (error) {
      rmSync(temp, { force: true });
      throw error;
    }
  });

  return Promise.all(tasks);
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";

if (invokedPath === fileURLToPath(import.meta.url)) {
  if (process.env.SKIP_TEST_STREAMS === "1") {
    console.log("skipped: test-stream fixture generation (SKIP_TEST_STREAMS=1)");
  } else {
    const args = process.argv.slice(2);
    const force = args.includes("--force");
    const directory = args.find((arg) => !arg.startsWith("--"))
      ? path.resolve(args.find((arg) => !arg.startsWith("--")))
      : defaultDir;

    try {
      const outcomes = await generateTestStreams(directory, { force });

      for (const outcome of outcomes) {
        console.log(`${outcome.status}: ${outcome.file}`);
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    }
  }
}
