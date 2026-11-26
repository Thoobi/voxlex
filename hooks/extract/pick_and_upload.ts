import { useIsMutating } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { useExtractBook, UPLOAD_BOOK_MUTATION_KEY } from '@/hooks/extract/extract_book';
import { toast } from 'sonner-native';
import { useFilestore } from '@/store/files';
import { ApiError } from '@/service/apiclient';
import { errorMessage } from '@/lib/errors';
import { capitalizeFirst } from '@/lib/book_text';
import type { Book } from '@/service/book/books';

/**
 * Opens the document picker and uploads the chosen book. Used by both the upload card and the
 * "+" actions sheet. `isUploading` is true while ANY upload runs, wherever it was started.
 */
export const usePickAndUploadBook = ({
  onAlreadyInLibrary,
}: {
  /** The same file (matched by content) is already in the library: open that book */
  onAlreadyInLibrary?: (book: Book) => void;
} = {}) => {
  const { mutate: uploadBook } = useExtractBook();
  const setSelectedFile = useFilestore((s) => s.setSelectedFile);
  const isUploading = useIsMutating({ mutationKey: UPLOAD_BOOK_MUTATION_KEY }) > 0;

  const pickAndUpload = async () => {
    const file = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'application/epub+zip', 'application/x-mobipocket-ebook'],
      copyToCacheDirectory: true,
    });
    if (file.canceled) return;

    const asset = file.assets[0];
    const fileToUpload = {
      uri: asset.uri,
      name: asset.name,
      size: asset.size ?? 0,
      mimeType: asset.mimeType ?? 'application/octet-stream',
      lastModified: Date.now(),
    };

    setSelectedFile(fileToUpload);
    // Pass the payload directly so the mutation gets it immediately
    uploadBook(fileToUpload, {
      onSuccess: () =>
        toast.success('Uploading your book', {
          description: 'It’ll show as “Processing…” until it’s ready to read.',
        }),
      onError: (err) => {
        const existing =
          err instanceof ApiError && err.statusCode === 409
            ? (err.data as { book?: Book } | undefined)?.book
            : undefined;
        if (existing) {
          toast('Already in your library', {
            description: `“${capitalizeFirst(existing.title)}” is already there.`,
            ...(onAlreadyInLibrary &&
              existing.status === 'ready' && {
                action: { label: 'Open', onClick: () => onAlreadyInLibrary(existing) },
              }),
          });
          return;
        }
        toast.error('Upload failed', {
          description: errorMessage(err, { 400: 'Only EPUB and PDF files can be uploaded' }),
        });
      },
    });
    setSelectedFile(null);
  };

  return { pickAndUpload, isUploading };
};
