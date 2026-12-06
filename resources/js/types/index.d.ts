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
