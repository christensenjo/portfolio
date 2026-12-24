import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vite-plus/test';

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    usePage: () => ({ props: { name: 'Joel', appUrl: 'https://joelchristensen.dev' } }),
}));

const { default: Me } = await import('@/pages/me');

describe('/me', () => {
    const html = renderToStaticMarkup(<Me />);

    it('has a cell for every passion to land on', () => {
        for (const id of ['family', 'basketball', 'running', 'games']) {
            expect(html).toContain(`id="${id}"`);
        }
    });

    it('lays out every width in CSS, so the server HTML needs no reflow', () => {
        expect(html).toContain('--grid-column-base:');
        expect(html).toContain('--grid-column-sm:');
        expect(html).toContain('--grid-column-wide:');
    });

    it('has no section headings beyond the page header', () => {
        expect(html.match(/<h[1-6]/g)).toEqual(['<h1']);
    });
});
