import { create } from 'zustand';

interface FileType {
  lastModified: number;
  mimeType: string;
  name: string;
  size: number;
  uri: string;
}

interface FileState {
  selectedFile: FileType | null;
  setSelectedFile: (selectedFile: FileType | null) => void;
}

export const useFilestore = create<FileState>((set) => ({
  selectedFile: null,
  setSelectedFile: (selectedFile) =>
    set(() => ({
      selectedFile: selectedFile,
    })),
}));
