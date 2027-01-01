/** A book on Joel's "recently-finished" shelf. `cover` is under public/. */
export type FinishedBook = {
    title: string;
    author: string;
    cover: string;
};

/** Joel's "recently-finished" shelf, newest first, shown in the /me books cell. The cell has room for 4. */
export const RECENTLY_FINISHED: FinishedBook[] = [
    {
        title: 'Batman (2025-) #1',
        author: 'Matt Fraction',
        cover: '/images/books/batman-2025-1.jpg',
    },
    {
        title: 'Terminal #1',
        author: 'Robert Kirkman',
        cover: '/images/books/terminal-1.jpg',
    },
    {
        title: 'Dune Messiah (Dune, #2)',
        author: 'Frank Herbert',
        cover: '/images/books/dune-messiah.jpg',
    },
    {
        title: 'The Odyssey: The Fitzgerald Translation',
        author: 'Homer',
        cover: '/images/books/the-odyssey.jpg',
    },
];
