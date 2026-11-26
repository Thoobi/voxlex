import { useMutation } from '@tanstack/react-query';
import { extractBook } from '@/service/book/extract_book';
import { useFilestore } from '@/store/files';
import { queryClient } from '@/lib/query_client';
import { queryKeys } from '@/hooks/query_keys';

/** Shared key so any screen can tell an upload is in progress (see usePickAndUploadBook). */
export const UPLOAD_BOOK_MUTATION_KEY = ['upload-book'] as const;

interface FileType {
  lastModified: number;
  mimeType: string;
  name: string;
  size: number;
  uri: string;
}

export const useExtractBook = () => {
  const { setSelectedFile } = useFilestore();
  const mutation = useMutation({
    mutationKey: UPLOAD_BOOK_MUTATION_KEY,
    mutationFn: async (data: FileType) => {
      const result = await extractBook(data);
      return result;
    },
    onSuccess: () => {
      setSelectedFile(null);
      // Show the new book (status `processing`) on the home screen; useBooks polls until it's ready
      queryClient.invalidateQueries({ queryKey: queryKeys.books });
    },
  });

  return mutation;
};
