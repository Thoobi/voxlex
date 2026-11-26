import { apiclient, unwrap } from '@/service/apiclient';
import { fileWithName } from '@/lib/utils';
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
  // Upload under the picker's original name (e.g. "Once You're Lucky - Sarah Lacy.pdf"), not
  // the UUID of Android's cache copy: the server uses it as the title when the file has none.
  const { file, cleanup } = fileWithName(data.uri, data.name);
  try {
    const formData = new FormData();
    formData.append('file', file, data.name);
    const res = await apiclient.post<{ book: Book }>('books/upload', formData);
    // Throw on failure so the mutation's onError fires instead of "succeeding" with no data
    return unwrap(res);
  } finally {
    cleanup();
  }
}
