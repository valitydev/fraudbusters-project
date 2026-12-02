import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { CatalogSelection } from '../../../../utils/catalog-selection';

@Component({
    // Attribute selector keeps the native table row/head element for table semantics.
    // eslint-disable-next-line @angular-eslint/component-selector
    selector: 'tr[fb-template-header]',
    templateUrl: 'template-header.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false,
})
export class TemplateHeaderComponent {
    @Input() showAuthor = false;
    @Input() selection?: CatalogSelection;
    @Input() visibleIds: readonly string[] = [];
    @Input() selectionDisabled = false;
}
