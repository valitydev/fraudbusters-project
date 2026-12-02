import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { skip } from 'rxjs/operators';

import { PaymentTemplatesService } from '../../../../api';
import { ConfigService } from '../../../../config';
import { createTemplateCatalog } from '../../../../shared/components/templates-table/template-catalog';
import { CATALOG_SORT_OPTIONS, CatalogSort } from '../../../../shared/utils/catalog';
import { catalogSearchQuery } from '../../../../shared/utils/catalog-collection';
import { CatalogRemoval } from '../../services/catalog-removal';
import { FetchPaymentTemplatesService } from '../../services/fetch-payment-templates.service';

@Component({
    templateUrl: 'payment-templates.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [FetchPaymentTemplatesService],
    standalone: false,
})
export class PaymentTemplatesComponent {
    readonly sortOptions = CATALOG_SORT_OPTIONS;
    readonly catalog = createTemplateCatalog(this.route, this.config.pageSize, () => this.fetchTemplatesService.all());

    readonly removal = new CatalogRemoval(
        'template',
        (id) => this.templates.deleteTemplate(id),
        () => this.catalog.refresh()
    );

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private config: ConfigService,
        private fetchTemplatesService: FetchPaymentTemplatesService,
        private templates: PaymentTemplatesService
    ) {
        catalogSearchQuery(route)
            .pipe(skip(1), takeUntilDestroyed(inject(DestroyRef)))
            .subscribe(() => this.removal.selection.clear());
    }

    setSort(sort: CatalogSort): void {
        this.removal.selection.clear();
        this.catalog.sort(sort);
    }

    editTemplate(id: string): void {
        void this.router.navigate(['/template', id], { queryParams: { returnUrl: this.router.url } });
    }

    copyTemplate(id: string): void {
        void this.router.navigate(['/template/new', id], { queryParams: { returnUrl: this.router.url } });
    }
}
