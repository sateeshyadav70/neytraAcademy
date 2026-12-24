import { ValidationError } from "@/lib/errors";

const MAX_BODY_BYTES = 16 * 1024;

export async function readJsonBody(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new ValidationError("Request body is required");
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let offset = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.length > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new ValidationError("Request body is too large");
      }
      bytes.set(value, offset);
      offset += value.length;
    }
    return JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset)));
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError("Request body must be valid JSON");
  } finally {
    reader.releaseLock();
  }
}
