/** A book on Joel's "recently-finished" shelf. `read` is the day he finished it; `cover` is under public/. */
export type FinishedBook = {
    title: string;
    author: string;
    read: string;
    cover: string;
};

/** Joel's "recently-finished" shelf, newest first, shown in the /me books cell. The cell has room for 4. */
export const RECENTLY_FINISHED: FinishedBook[] = [
    {
        title: 'Batman (2025-) #1',
        author: 'Matt Fraction',
        read: '2026-11-11',
        cover: '/images/books/batman-2025-1.jpg',
    },
    {
        title: 'Terminal #1',
        author: 'Robert Kirkman',
        read: '2026-11-11',
        cover: '/images/books/terminal-1.jpg',
    },
    {
        title: 'Dune Messiah (Dune, #2)',
        author: 'Frank Herbert',
        read: '2026-11-08',
        cover: '/images/books/dune-messiah.jpg',
    },
    {
        title: 'The Odyssey: The Fitzgerald Translation',
        author: 'Homer',
        read: '2026-08-31',
        cover: '/images/books/the-odyssey.jpg',
    },
];
