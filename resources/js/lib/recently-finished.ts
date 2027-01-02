/** A book on Joel's "recently-finished" shelf. `cover` is under public/, and `url` is its Goodreads page. */
export type FinishedBook = {
    title: string;
    author: string;
    cover: string;
    url: string;
};

/** Joel's "recently-finished" shelf, newest first, shown in the /me books cell. The cell has room for 4. */
export const RECENTLY_FINISHED: FinishedBook[] = [
    {
        title: 'Batman (2025-) #1',
        author: 'Matt Fraction',
        cover: '/images/books/batman-2025-1.jpg',
        url: 'https://www.goodreads.com/book/show/240208661-batman-2025--1',
    },
    {
        title: 'Terminal #1',
        author: 'Robert Kirkman',
        cover: '/images/books/terminal-1.jpg',
        url: 'https://www.goodreads.com/book/show/254616338-terminal-1',
    },
    {
        title: 'Dune Messiah (Dune, #2)',
        author: 'Frank Herbert',
        cover: '/images/books/dune-messiah.jpg',
        url: 'https://www.goodreads.com/book/show/44492285-dune-messiah',
    },
    {
        title: 'The Odyssey: The Fitzgerald Translation',
        author: 'Homer',
        cover: '/images/books/the-odyssey.jpg',
        url: 'https://www.goodreads.com/book/show/160587784-the-odyssey',
    },
];
