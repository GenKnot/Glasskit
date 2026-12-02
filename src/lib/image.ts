// Decode a data URL without fetch(), so page CSP never gets involved.
export function dataUrlToBlob(url: string): Blob {
  const [head, body] = url.split(",");
  const type = head.slice(5, head.indexOf(";"));
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

export const dataUrlToBitmap = (url: string) => createImageBitmap(dataUrlToBlob(url));
