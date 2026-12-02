import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { startWith } from 'rxjs/operators';

import { PaymentReferencesService } from '../../../../api/payments/references';
import { SortOrder } from '../../../../shared/constants/sort-order';
import { catalogSearchQuery } from '../../../../shared/utils/catalog-collection';
import { CatalogRemoval } from '../../services/catalog-removal';
import { FetchReferencesService } from '../../services/fetch-references.service';

@Component({
    templateUrl: 'payment-references.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [FetchReferencesService],
    standalone: false,
})
export class PaymentReferencesComponent {
    references$ = this.fetchReferencesService.fetchResultChanges$.pipe(
        startWith({ result: [], count: 0, hasMore: false })
    );

    inProgress$ = this.fetchReferencesService.inProgress$;

    readonly sortOptions = [
        { value: SortOrder.Asc, label: 'Template ID (A–Z)' },
        { value: SortOrder.Desc, label: 'Template ID (Z–A)' },
    ];

    sort = SortOrder.Asc;
    readonly targetFragment = undefined;
    readonly tableLabel = 'References';

    readonly removal = new CatalogRemoval(
        'reference',
        (id) => this.references.deleteReference({ id }),
        () => this.search()
    );

    private searchValue = '';

    constructor(
        route: ActivatedRoute,
        private fetchReferencesService: FetchReferencesService,
        private references: PaymentReferencesService
    ) {
        const destroyRef = inject(DestroyRef);
        catalogSearchQuery(route)
            .pipe(takeUntilDestroyed(destroyRef))
            .subscribe((query) => {
                this.removal.selection.clear();
                this.searchValue = query;
                this.search();
            });
    }

    setSort(order: SortOrder): void {
        this.removal.selection.clear();
        this.sort = order;
        this.search();
    }

    fetchMore(sortFieldValue: string): void {
        this.fetchReferencesService.fetchMore({
            sortFieldValue,
            searchValue: this.searchValue,
            sortOrder: this.sort,
            isGlobal: false,
            isDefault: false,
        });
    }

    private search(): void {
        this.fetchReferencesService.search({
            searchValue: this.searchValue,
            sortOrder: this.sort,
            isGlobal: false,
            isDefault: false,
        });
    }
}
