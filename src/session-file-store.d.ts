declare module 'session-file-store' {
  import type { Store } from 'express-session';

  interface FileStoreOptions {
    path?: string;
    retries?: number;
  }

  function FileStore(sessionModule: unknown): new (options?: FileStoreOptions) => Store;
  export default FileStore;
}
