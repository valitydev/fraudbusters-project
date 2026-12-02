import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
    catchError,
    concatMap,
    defer,
    filter,
    finalize,
    first,
    from,
    map,
    Observable,
    of,
    switchMap,
    toArray,
} from 'rxjs';

import { CatalogMetadataService } from '../../../shared/components/catalog-panel/catalog-metadata.service';
import { ConfirmActionDialogComponent } from '../../../shared/components/confirm-action-dialog';
import { CatalogSelection } from '../../../shared/utils/catalog-selection';

export class CatalogRemoval {
    readonly selection = new CatalogSelection();

    private readonly dialog = inject(MatDialog);
    private readonly snackBar = inject(MatSnackBar);
    private readonly destroyRef = inject(DestroyRef);
    private readonly metadata = inject(CatalogMetadataService);

    constructor(
        private itemName: string,
        private deleteItem: (id: string) => Observable<unknown>,
        private refresh: () => void
    ) {}

    removeSelected(): void {
        this.remove([...this.selection.selected()]);
    }

    remove(ids: readonly (string | undefined)[]): void {
        const items = [...new Set(ids.filter(Boolean))];
        if (!items.length || this.selection.busy()) {
            return;
        }

        const title =
            items.length === 1 ? `Remove ${this.itemName} ${items[0]}?` : `Remove ${items.length} ${this.itemName}s?`;
        this.selection.busy.set(true);
        this.dialog
            .open(ConfirmActionDialogComponent, { data: { title, confirmLabel: 'Remove', destructive: true } })
            .afterClosed()
            .pipe(
                filter((result) => result === 'confirm'),
                takeUntilDestroyed(this.destroyRef),
                switchMap(() =>
                    from(items).pipe(
                        concatMap((id) =>
                            defer(() => this.deleteItem(id)).pipe(
                                first(),
                                map(() => ({ id, removed: true, error: undefined })),
                                catchError((error: unknown) => of({ id, removed: false, error }))
                            )
                        ),
                        toArray()
                    )
                ),
                finalize(() => this.selection.busy.set(false))
            )
            .subscribe((results) => {
                const removed = results.filter((result) => result.removed).map(({ id }) => id);
                const failed = results.length - removed.length;
                if (removed.length) {
                    this.selection.toggle(removed, false);
                    if (!this.destroyRef.destroyed) {
                        this.refresh();
                    }
                    this.metadata.refresh();
                }

                let message = `Removed ${removed.length} of ${items.length} ${this.itemName}s.`;
                if (items.length === 1) {
                    const error = results[0].error;
                    const status = error instanceof HttpErrorResponse && error.status ? ` (HTTP ${error.status})` : '';
                    message = failed
                        ? `Could not remove ${this.itemName} ${items[0]}${status}.`
                        : `Removed ${this.itemName} ${items[0]}.`;
                } else if (failed) {
                    message += ` ${failed} could not be removed.`;
                }
                this.snackBar.open(message, 'OK', { duration: failed ? 5000 : 2000 });
            });
    }
}
