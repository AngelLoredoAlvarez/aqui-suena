import { MEDIA_EMBEDDING_DIMENSIONS } from "@aqui-suena/api/domain/support/media/media-insight";
import {
  decodeMediaEmbedding,
  encodeMediaEmbedding,
} from "@aqui-suena/api/infrastructure/support/codec/media-embedding-codec";
import { DataIntegrityError, ValidationError } from "@aqui-suena/api/shared/domain-error";
import { describe, expect, it } from "vitest";

function vector(): number[] {
  return Array.from({ length: MEDIA_EMBEDDING_DIMENSIONS }, () => 0.5);
}

describe("media embedding codec", () => {
  it("round-trips 768 float32 values in 3072 bytes", () => {
    const encoded = encodeMediaEmbedding(vector());

    expect(encoded.byteLength).toBe(3072);
    expect(decodeMediaEmbedding(encoded)).toEqual(vector());
  });

  it("decodes the byte array D1 returns for a blob", () => {
    const encoded = encodeMediaEmbedding(vector());
    const bytes = Array.from(new Uint8Array(encoded));

    expect(decodeMediaEmbedding(bytes)).toEqual(vector());
  });

  it("rejects an embedding with the wrong number of values", () => {
    expect(() => encodeMediaEmbedding([1, 2, 3])).toThrow(ValidationError);
  });

  it("rejects a persisted blob with the wrong byte length", () => {
    expect(() => decodeMediaEmbedding(new ArrayBuffer(8))).toThrow(DataIntegrityError);
    expect(() => decodeMediaEmbedding([1, 2, 3])).toThrow(DataIntegrityError);
  });
});
