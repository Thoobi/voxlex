import { File } from 'expo-file-system/next';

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
