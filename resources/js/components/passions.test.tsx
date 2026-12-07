import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vite-plus/test';

import { PassionList } from '@/components/passions';

describe('PassionList', () => {
    const html = renderToStaticMarkup(<PassionList />);

    it('links each passion to its cell on /me', () => {
        expect(html.match(/<a /g)).toHaveLength(4);
        for (const id of ['family', 'basketball', 'running', 'games']) {
            expect(html).toContain(`href="/me#${id}"`);
            expect(html).toContain(`data-page-part="passion-${id}"`);
        }
    });

    it('is plain links, with no hint or disclosure', () => {
        expect(html).not.toContain('aria-expanded');
        expect(html).not.toContain('<button');
    });
});
