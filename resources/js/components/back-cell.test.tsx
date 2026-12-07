import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vite-plus/test';

import { BackCell } from '@/components/back-cell';

describe('BackCell', () => {
    const html = renderToStaticMarkup(<BackCell col={1} row={1} href="/#work" label="Back" />);

    it('is one link that fills the cell and reads `< - -`', () => {
        expect(html.match(/<a /g)).toHaveLength(1);
        expect(html).toContain('href="/#work"');
        expect(html).toContain('&lt; - -</a>');
        expect(html).toMatch(/<a [^>]*class="[^"]*\bh-full w-full\b/);
    });

    it('has an accessible name instead of the symbol', () => {
        expect(html).toContain('aria-label="Back"');
    });
});
