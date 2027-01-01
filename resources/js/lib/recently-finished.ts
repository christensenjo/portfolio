/** A book on Joel's "recently-finished" shelf. */
export type FinishedBook = {
    title: string;
    author: string;
};

/**
 * Joel's "recently-finished" shelf, most recent first, shown in the /me books cell. It holds 4 books; the cell shows
 * its bookshelf drawing while the list is empty.
 */
// TODO(joel): add the 4 recently finished books, as { title: '…', author: '…' } entries.
export const RECENTLY_FINISHED: FinishedBook[] = [];
