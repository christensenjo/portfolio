// @vitest-environment happy-dom

import { beforeAll, describe, expect, it, vi } from 'vite-plus/test';

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    createInertiaApp: vi.fn(),
}));

beforeAll(async () => {
    await import('@/app');
});

describe('page titles after instant visits', () => {
    it('uses the response title even when replacing the page fires no navigate event', () => {
        document.head.innerHTML = '<title data-inertia="title">Joel Christensen</title>';

        for (const [html, title] of [
            ['cto @ voyyance | Joel Christensen', 'cto @ voyyance | Joel Christensen'],
            ['PLACEHOLDER: Joel Christensen design system', 'PLACEHOLDER: Joel Christensen design system'],
            ['PLACEHOLDER: /me page title', 'PLACEHOLDER: /me page title'],
            ['R&amp;D &lt;notes&gt; | Joel Christensen', 'R&D <notes> | Joel Christensen'],
            ['Joel Christensen', 'Joel Christensen'],
        ]) {
            document.dispatchEvent(
                new CustomEvent('inertia:success', {
                    detail: { page: { props: { head: [`<title data-inertia="title">${html}</title>`] } } },
                }),
            );

            expect(document.title).toBe(title);
            expect(document.head.querySelectorAll('title')).toHaveLength(1);
        }
    });
});
