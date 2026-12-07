import { Cell, Grid } from '@/components/grid';
import { PASSIONS } from '@/components/passions';

const HOBBIES = PASSIONS.filter((passion) => passion.id !== 'family');

/** A cell per hobby: its name, and room above it for a photo or icon later. Each is a homepage passion's target. */
export const Hobbies = () => (
    <Grid cols={3} rows={1}>
        {HOBBIES.map((hobby, index) => (
            <Cell
                key={hobby.id}
                data-page-part={`passion-${hobby.id}`}
                col={index + 1}
                row={1}
                stroke="t r b l"
                surface
            >
                <div
                    id={hobby.id}
                    tabIndex={-1}
                    className="flex h-full scroll-mt-16 flex-col justify-end p-3 text-sm leading-snug outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                    {hobby.label}
                </div>
            </Cell>
        ))}
    </Grid>
);
