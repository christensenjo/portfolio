export interface Auth {
    user: User;
}

export interface SharedData {
    name: string;
    auth: Auth;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

/** A side project linked from the work section (and from a passion's detail). */
export interface SideProject {
    name: string;
    href: string;
}

/** A job from `resources/content/work/{slug}.md`; `body` is the Markdown rendered to HTML. */
export interface Job {
    slug: string;
    name: string;
    role: string;
    href: string;
    summary: string;
    start: string;
    end: string | null;
    stack: string[];
    letter: boolean;
    body: string;
}

/** A review from Joel's Letterboxd RSS feed; `text` is plain text and `date` is relative, such as "2 days ago". */
export interface Review {
    title: string;
    year: number | null;
    rating: number | null;
    text: string;
    url: string;
    published: string;
    date: string;
}

/** A track from Joel's Spotify top tracks; `art` is an album cover, when Spotify has one. */
export interface TopTrack {
    id: string;
    name: string;
    artists: string[];
    url: string;
    art: string | null;
}

/** Joel's Spotify top tracks and artists of the last four weeks, with his profile URL. */
export interface TopItems {
    profile: string;
    tracks: TopTrack[];
    artists: TopArtist[];
}

export interface TopArtist {
    name: string;
    url: string;
}

/** One of Joel's Goodreads shelves; `name` is its slug, such as "currently-reading". */
export interface Shelf {
    profile: string;
    name: string;
    books: Book[];
}

export interface Book {
    title: string;
    author: string;
    cover: string | null;
    rating: number | null;
    url: string;
}

/** Games from Joel's Steam library: the last two weeks' when `recent`, otherwise his most played. */
export interface GameLibrary {
    profile: string;
    recent: boolean;
    games: Game[];
}

export interface Game {
    id: number;
    name: string;
    hours: number;
    recent_hours: number | null;
    url: string;
    image: string;
}

/** Joel's latest Strava runs, and his totals for the year when they're known. */
export interface Running {
    profile: string | null;
    runs: Run[];
    year: { runs: number; miles: number } | null;
}

/** `time` and `pace` (per mile) are clock times, and `date` is relative, such as "2 days ago". */
export interface Run {
    name: string;
    miles: number;
    time: string;
    pace: string;
    started: string;
    date: string;
    url: string;
}

/** The Utah Jazz's current or last game, and their next one. */
export interface JazzGames {
    latest: JazzGame | null;
    next: JazzGame | null;
}

/** `date` is the tip-off in ISO 8601; there's no `score` before it. */
export interface JazzGame {
    opponent: string;
    home: boolean;
    date: string;
    live: boolean;
    score: { jazz: string; opponent: string } | null;
    url: string;
}
