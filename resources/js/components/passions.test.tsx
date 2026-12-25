import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vite-plus/test';

import { PassionList } from '@/components/passions';

describe('PassionList', () => {
    const html = renderToStaticMarkup(<PassionList />);

    it('links each passion to its cell on /me', () => {
        expect(html.match(/<a /g)).toHaveLength(4);
        for (const id of ['family', 'basketball', 'running', 'fantasy']) {
            expect(html).toContain(`href="/me#${id}"`);
            expect(html).toContain(`data-page-part="passion-${id}"`);
        }
    });
});
