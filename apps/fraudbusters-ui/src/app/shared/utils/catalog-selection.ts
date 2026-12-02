import { Signal, signal } from '@angular/core';

export class CatalogSelection {
    readonly selected: Signal<ReadonlySet<string>>;
    readonly busy = signal(false);

    private readonly ids = signal<ReadonlySet<string>>(new Set());

    constructor() {
        this.selected = this.ids.asReadonly();
    }

    state(visibleIds: readonly string[]): { checked: boolean; indeterminate: boolean } {
        const selected = this.selected();
        const count = visibleIds.filter((id) => selected.has(id)).length;
        return {
            checked: count > 0 && count === visibleIds.length,
            indeterminate: count > 0 && count < visibleIds.length,
        };
    }

    toggle(ids: readonly (string | undefined)[], checked: boolean): void {
        this.ids.update((current) => {
            const next = new Set(current);
            for (const id of ids) {
                if (id) {
                    if (checked) {
                        next.add(id);
                    } else {
                        next.delete(id);
                    }
                }
            }
            return next;
        });
    }

    clear(): void {
        this.ids.set(new Set());
    }
}
