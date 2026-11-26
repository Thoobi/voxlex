import { File, Directory, Paths } from 'expo-file-system/next';

export async function fileUriToBlob(fileUri: string): Promise<Blob> {
  // Handle HTTP URLs (from Metro bundler in development)
  if (fileUri.startsWith('http://') || fileUri.startsWith('https://')) {
    const response = await fetch(fileUri);
    return await response.blob();
  }

  // Handle file:// URIs
  let normalizedUri = fileUri;
  if (!normalizedUri.startsWith('file://')) {
    if (!normalizedUri.startsWith('/')) {
      normalizedUri = `/${normalizedUri}`;
    }
    normalizedUri = `file://${normalizedUri}`;
  }
  normalizedUri = normalizedUri.replace(/^file:\/+/, 'file:///');

  const file = new File(normalizedUri);
  return file as unknown as Blob;
}

const toFileUri = (uri: string) => {
  let normalized = uri;
  if (!normalized.startsWith('file://')) {
    if (!normalized.startsWith('/')) normalized = `/${normalized}`;
    normalized = `file://${normalized}`;
  }
  return normalized.replace(/^file:\/+/, 'file:///');
};

/**
 * A copy of a picked file that carries its real name, for multipart uploads.
 *
 * Android's picker hands us a cache copy named by a UUID, and expo/fetch takes the multipart
 * filename from the File object itself (the 3rd FormData.append argument is ignored for
 * expo-file-system Files). The server uses that filename as the book title when the file has
 * none, so we copy to `<cache>/uploads/<timestamp>/<original name>`. Call `cleanup()` afterwards.
 */
export function fileWithName(uri: string, name: string): { file: Blob; cleanup: () => void } {
  const source = new File(toFileUri(uri));
  const safeName = name.replace(/[\\/:*?"<>|]/g, '_').trim();
  if (!safeName || source.name === safeName) {
    return { file: source as unknown as Blob, cleanup: () => {} };
  }
  const dir = new Directory(Paths.cache, 'uploads', `${Date.now()}`);
  dir.create({ intermediates: true, idempotent: true });
  const copy = new File(dir, safeName);
  source.copy(copy);
  return {
    file: copy as unknown as Blob,
    cleanup: () => {
      try {
        dir.delete();
      } catch {
        // best effort: it's in the cache folder anyway
      }
    },
  };
}
