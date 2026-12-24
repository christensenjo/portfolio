export const SITE_EMAIL = 'joelchristensen.dev@gmail.com';

export type SocialLink = {
    label: string;
    href: string;
};

export const SOCIAL_LINKS: SocialLink[] = [
    { href: 'https://github.com/christensenjo', label: '/github' },
    { href: 'https://twitter.com/dataSaysJoel', label: '/twitter' },
    { href: 'https://www.linkedin.com/in/full-stack-joel-christensen/', label: '/linkedin' },
    { href: `mailto:${SITE_EMAIL}`, label: '/email' },
];
