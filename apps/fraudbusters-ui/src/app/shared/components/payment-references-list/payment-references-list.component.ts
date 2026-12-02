import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { PaymentReference } from '../../../api/fb-management/swagger-codegen/model/paymentReference';
import { CatalogSelection } from '../../utils/catalog-selection';
import { ReferenceRow } from '../reference-table/reference-table.component';

@Component({
    selector: 'fb-payment-references-list',
    templateUrl: 'payment-references-list.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false,
})
export class PaymentReferencesListComponent {
    rows: ReferenceRow<PaymentReference>[] = [];

    @Input()
    set references(references: PaymentReference[]) {
        this.rows = references.map((source) => ({
            ...source,
            targetId: source.templateId,
            scopeId: source.shopId,
            source,
        }));
    }

    @Input() targetFragment?: string;
    @Input() selection?: CatalogSelection;
    @Input() selectionDisabled = false;

    @Output()
    deleteItem = new EventEmitter<PaymentReference>();

    @Input() tableLabel = 'References';
}
