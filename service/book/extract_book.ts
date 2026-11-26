import { apiclient, unwrap } from '@/service/apiclient';
import { fileUriToBlob } from '@/lib/utils';
import type { Book } from '@/service/book/books';

interface FileType {
  lastModified: number;
  mimeType: string;
  name: string;
  size: number;
  uri: string;
}

/**
 * POST /books/upload (.epub or .pdf). Returns right away with the book in `processing`; parsing
 * runs in the background, so poll GET /books until it's `ready` or `failed`.
 */
export async function extractBook(data: FileType) {
  const formData = new FormData();
  const file = await fileUriToBlob(data.uri);
  formData.append('file', file, data.name);
  const res = await apiclient.post<{ book: Book }>('books/upload', formData);
  // Throw on failure so the mutation's onError fires instead of "succeeding" with no data
  return unwrap(res);
}
