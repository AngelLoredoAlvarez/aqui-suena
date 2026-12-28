import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FIXTURES, isFaststart } from "./generate-test-streams.mjs";

function box(type, payloadLength = 0) {
  const buffer = Buffer.alloc(8 + payloadLength);
  buffer.writeUInt32BE(buffer.length, 0);
  buffer.write(type, 4, 4, "ascii");
  return buffer;
}

describe("isFaststart", () => {
  it("accepts a file whose moov box precedes mdat", () => {
    const buffer = Buffer.concat([box("ftyp", 4), box("moov", 4), box("mdat", 4)]);
    assert.equal(isFaststart(buffer), true);
  });

  it("rejects a file whose moov box comes after mdat", () => {
    const buffer = Buffer.concat([box("ftyp", 4), box("mdat", 4), box("moov", 4)]);
    assert.equal(isFaststart(buffer), false);
  });

  it("rejects an empty or truncated buffer", () => {
    assert.equal(isFaststart(Buffer.alloc(4)), false);
  });
});

describe("fixture generation settings", () => {
  it("keeps every temporary stream at 60 seconds", () => {
    assert.equal(FIXTURES.length, 3);

    for (const { source } of FIXTURES) {
      assert.match(source, /:d=60$/);
    }
  });
});
