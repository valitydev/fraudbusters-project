import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';

import { ConfigService } from '../../config';
import { DefaultPaymentReferencesComponent } from './components/payment-dafeult-references/default-payment-references.component';
import { PaymentReferencesComponent } from './components/payment-references/payment-references.component';
import { PaymentTemplatesComponent } from './components/payment-templates/payment-templates.component';
import { TemplatesModule } from './templates.module';
import { CatalogMetadataService } from '../../shared/components/catalog-panel/catalog-metadata.service';
import { ConfirmActionDialogComponent } from '../../shared/components/confirm-action-dialog';

describe('Payment catalog bulk removal', () => {
    for (const { tab, endpoint, title } of [
        { tab: PaymentReferencesComponent, endpoint: 'payments-references', title: 'Remove 2 references?' },
        {
            tab: DefaultPaymentReferencesComponent,
            endpoint: 'payments-references/default',
            title: 'Remove 2 default references?',
        },
        { tab: PaymentTemplatesComponent, endpoint: 'payments-templates', title: 'Remove 2 templates?' },
    ]) {
        it(`confirms once and keeps just the failed row selected in ${tab.name}`, () => {
            const first = new Subject<'cancel' | 'confirm'>();
            const second = new Subject<'cancel' | 'confirm'>();
            const retry = new Subject<'cancel' | 'confirm'>();
            const open = jasmine
                .createSpy('open')
                .and.returnValues(
                    { afterClosed: () => first },
                    { afterClosed: () => second },
                    { afterClosed: () => retry }
                );
            const notify = jasmine.createSpy('notify');
            const refresh = jasmine.createSpy('refresh');
            TestBed.configureTestingModule({
                imports: [TemplatesModule],
                providers: [
                    provideRouter([]),
                    provideHttpClient(),
                    provideHttpClientTesting(),
                    { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
                    { provide: ConfigService, useValue: { fbManagementEndpoint: '/management', pageSize: 20 } },
                    { provide: CatalogMetadataService, useValue: { refresh } },
                    { provide: MatDialog, useValue: { open } },
                    { provide: MatSnackBar, useValue: { open: notify } },
                ],
            });

            const fixture = TestBed.createComponent(tab as Type<unknown>);
            const http = TestBed.inject(HttpTestingController);
            const page = fixture.nativeElement as HTMLElement;
            const url = `/management/${endpoint}`;
            const rows = ['alpha', 'beta', 'gamma'].map((id) => ({ id, templateId: 'shared-template' }));
            const load = (result: typeof rows) => {
                http.expectOne((request) => request.method === 'GET' && request.url === `${url}/filter`).flush({
                    result,
                    count: result.length,
                });
                fixture.detectChanges();
            };
            const checkbox = (parent: 'thead' | 'tbody', index = 0) =>
                page.querySelectorAll<HTMLInputElement>(`${parent} input[type="checkbox"]`)[index];
            const removeSelected = () => {
                const action = Array.from(page.querySelectorAll<HTMLButtonElement>('.table-selection button')).find(
                    (button) => button.textContent.trim() === 'Remove selected'
                );
                action.click();
                fixture.detectChanges();
            };

            fixture.detectChanges();
            load(rows);
            checkbox('tbody').click();
            fixture.detectChanges();
            expect(checkbox('thead').indeterminate).toBeTrue();
            checkbox('thead').click();
            fixture.detectChanges();
            expect(checkbox('thead').checked).toBeTrue();
            checkbox('tbody', 2).click();
            fixture.detectChanges();
            expect(page.querySelector('.table-selection').textContent).toContain('2 selected');

            removeSelected();
            expect(open).toHaveBeenCalledTimes(1);
            expect(open).toHaveBeenCalledWith(ConfirmActionDialogComponent, {
                data: { title, confirmLabel: 'Remove', destructive: true },
            });
            http.expectNone((request) => request.method === 'DELETE');
            first.next('cancel');
            first.complete();
            fixture.detectChanges();
            expect(page.querySelector('.table-selection').textContent).toContain('2 selected');

            removeSelected();
            second.next('confirm');
            second.complete();
            expect(open).toHaveBeenCalledTimes(2);
            http.expectOne({ method: 'DELETE', url: `${url}/alpha` }).flush({ id: 'alpha' });
            http.expectOne({ method: 'DELETE', url: `${url}/beta` }).flush(null, {
                status: 409,
                statusText: 'Conflict',
            });
            load(rows.slice(1));

            expect(refresh).toHaveBeenCalledTimes(1);
            expect(notify.calls.mostRecent().args[0]).toContain('1 could not be removed');
            expect(page.querySelector('.table-selection').textContent).toContain('1 selected');
            expect(checkbox('tbody').checked).toBeTrue();
            expect(checkbox('tbody', 1).checked).toBeFalse();

            removeSelected();
            retry.next('confirm');
            retry.complete();
            http.expectOne({ method: 'DELETE', url: `${url}/beta` }).flush({ id: 'beta' });
            load(rows.slice(2));
            expect(refresh).toHaveBeenCalledTimes(2);
            expect(page.querySelector('.table-selection')).toBeNull();
            http.verify();
        });
    }
});
