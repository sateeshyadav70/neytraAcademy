let preflightStream: MediaStream | null = null;

export function keepPreflightStream(stream: MediaStream) {
  preflightStream?.getTracks().forEach((track) => track.stop());
  preflightStream = stream;
}

export function takePreflightStream() {
  const stream = preflightStream;
  preflightStream = null;
  return stream;
}

export function discardPreflightStream(stream: MediaStream) {
  if (preflightStream === stream) preflightStream = null;
  stream.getTracks().forEach((track) => track.stop());
}
