import { MEDIA_EMBEDDING_DIMENSIONS } from "@aqui-suena/api/domain/support/media/media-insight";
import { DataIntegrityError, ValidationError } from "@aqui-suena/api/shared/domain-error";

const BYTES_PER_VALUE = Float32Array.BYTES_PER_ELEMENT;
const EXPECTED_BYTES = MEDIA_EMBEDDING_DIMENSIONS * BYTES_PER_VALUE;

export function encodeMediaEmbedding(values: readonly number[]): ArrayBuffer {
  if (values.length !== MEDIA_EMBEDDING_DIMENSIONS) {
    throw new ValidationError(
      `embedding must contain ${MEDIA_EMBEDDING_DIMENSIONS} values, received ${values.length}`,
    );
  }

  const buffer = new ArrayBuffer(EXPECTED_BYTES);
  new Float32Array(buffer).set(values);

  return buffer;
}

function storedBytes(input: ArrayBuffer | ArrayBufferView | readonly number[]): Uint8Array {
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }

  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }

  if (Array.isArray(input)) {
    return Uint8Array.from(input);
  }

  throw new DataIntegrityError("embedding", typeof input);
}

export function decodeMediaEmbedding(
  input: ArrayBuffer | ArrayBufferView | readonly number[],
): number[] {
  const bytes = Uint8Array.from(storedBytes(input));

  if (bytes.byteLength !== EXPECTED_BYTES) {
    throw new DataIntegrityError("embedding", `${bytes.byteLength} bytes`);
  }

  return Array.from(new Float32Array(bytes.buffer));
}
