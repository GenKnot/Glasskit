// Captures live in IndexedDB, shared by the background and extension pages.
// Nothing here ever leaves the machine.
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("glasskit", 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("captures")) db.createObjectStore("captures");
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const req = fn(db.transaction(store, mode).objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).finally(() => db.close());
}

export type Shape =
  | { kind: "arrow" | "box" | "blur"; color: string; size: number; x1: number; y1: number; x2: number; y2: number }
  | { kind: "pen"; color: string; size: number; points: number[] }
  | { kind: "text"; color: string; size: number; x: number; y: number; text: string };

export type Capture = {
  id: string;
  blob: Blob;
  thumb?: Blob;
  width: number;
  height: number;
  title: string;
  host: string;
  at: number;
  // Device captures share a group and carry a label like "Mobile · 390".
  group?: string;
  label?: string;
  notes?: Shape[];
};

export const putCapture = (c: Capture) => tx("captures", "readwrite", (s) => s.put(c, c.id));
export const getCapture = (id: string) => tx<Capture | undefined>("captures", "readonly", (s) => s.get(id));
export const deleteCapture = (id: string) => tx("captures", "readwrite", (s) => s.delete(id));
export const clearCaptures = () => tx("captures", "readwrite", (s) => s.clear());
export const allCaptures = async () =>
  (await tx<Capture[]>("captures", "readonly", (s) => s.getAll())).sort((a, b) => b.at - a.at);

export async function updateNotes(id: string, notes: Shape[]) {
  const c = await getCapture(id);
  if (c) await putCapture({ ...c, notes });
}

// Keep the newest `max`, or only the last day when history is turned off.
export async function pruneCaptures(keepHistory: boolean, max = 60) {
  const all = await allCaptures();
  const day = 24 * 60 * 60 * 1000;
  const drop = keepHistory ? all.slice(max) : all.filter((c) => Date.now() - c.at > day);
  for (const c of drop) await deleteCapture(c.id);
}

export const putValue = (key: string, value: unknown) => tx("kv", "readwrite", (s) => s.put(value, key));
export const getValue = <T>(key: string) => tx<T | undefined>("kv", "readonly", (s) => s.get(key));
