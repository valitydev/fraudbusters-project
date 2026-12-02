import { ChangeDetectionStrategy, Component, computed, DOCUMENT, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs/operators';

import { ANALYTICS_OPERATION_LABELS } from './analytics-operation-labels';
import { createAnalyticsReport } from './analytics-report';
import { AnalyticsData, BaseAnalyticsService } from './services/base-analytics.service';
import { ANALYTICS_OPERATIONS, AnalyticsOperation, analyticsOperation } from '../../../../api/analytics';
import { FraudResultSummary } from '../../../../api/fb-management/swagger-codegen/model/fraudResultSummary';

@Component({
    templateUrl: 'base-analytics.component.html',
    styleUrls: ['./base-analytics.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false,
})
export class BaseAnalyticsComponent {
    readonly state$ = this.analytics.state$;
    readonly operations = ANALYTICS_OPERATIONS;
    readonly operationLabels = ANALYTICS_OPERATION_LABELS;
    readonly operation = toSignal(
        this.route.queryParamMap.pipe(map((query) => analyticsOperation(query.get('operation')))),
        { initialValue: analyticsOperation(this.route.snapshot.queryParamMap.get('operation')) }
    );
    readonly labels = computed(() => ANALYTICS_OPERATION_LABELS[this.operation()]);
    readonly exporting = signal(false);
    readonly search = new FormControl('', { nonNullable: true });
    status = 'All';
    selectedRule: { template?: string; checkedRule?: string } | null = null;

    private readonly document = inject(DOCUMENT);
    private readonly snackBar = inject(MatSnackBar);

    constructor(private analytics: BaseAnalyticsService, private route: ActivatedRoute, private router: Router) {}

    setOperation(operation: AnalyticsOperation): void {
        if (operation === this.operation()) {
            return;
        }
        this.resetBreakdown();
        // Shops and wallets do not match across operations; the currency is kept when the other one has it.
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: {
                operation: operation === 'payouts' ? operation : null,
                shopId: null,
                walletId: null,
            },
            queryParamsHandling: 'merge',
        });
    }

    retry(): void {
        this.analytics.retry();
    }

    toggleRule(row: FraudResultSummary): void {
        this.selectedRule = this.isSelected(row) ? null : { template: row.template, checkedRule: row.checkedRule };
        if (this.selectedRule && this.status !== 'decline') {
            this.status = 'All';
        }
    }

    isSelected(row: FraudResultSummary): boolean {
        return (
            !!this.selectedRule &&
            this.selectedRule.template === row.template &&
            this.selectedRule.checkedRule === row.checkedRule
        );
    }

    setStatus(status: string): void {
        this.status = status;
        if (status !== 'All' && status !== 'decline') {
            this.selectedRule = null;
        }
    }

    resetBreakdown(): void {
        this.status = 'All';
        this.selectedRule = null;
        this.search.reset();
    }

    visibleRows(rows: FraudResultSummary[]): FraudResultSummary[] {
        const query = this.search.value.trim().toLowerCase();
        return rows.filter(
            (row) =>
                (this.status === 'All' || row.status?.toLowerCase() === this.status) &&
                (!this.selectedRule || (this.isSelected(row) && row.status?.toLowerCase() === 'decline')) &&
                `${row.template ?? ''} ${row.checkedRule ?? ''}`.toLowerCase().includes(query)
        );
    }

    async exportReport(data?: AnalyticsData): Promise<void> {
        if (!data || this.exporting()) {
            return;
        }
        this.exporting.set(true);
        try {
            const { fromTime, toTime } = data.parameters;
            const blob = await createAnalyticsReport(data, this.visibleRows(data.summaries));
            const url = URL.createObjectURL(blob);
            const link = this.document.createElement('a');
            link.href = url;
            link.download = `analytics-${data.parameters.operation}-${fromTime.slice(0, 10)}-${toTime.slice(
                0,
                10
            )}.xlsx`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 0);
        } catch {
            this.snackBar.open('Could not export the analytics report.', 'Dismiss', { duration: 4000 });
        } finally {
            this.exporting.set(false);
        }
    }
}
