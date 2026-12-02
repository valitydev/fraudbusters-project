import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, defer, of, Subject } from 'rxjs';

import { AuditComponent } from './audit.component';
import { AuditModule } from './audit.module';
import { AuditRemoteService } from '../../api/audit';
import { ConfigService } from '../../config';

describe(AuditComponent.name, () => {
    it('shows filters and a loader before either the filter options or logs arrive', () => {
        const commands = new Subject<string[]>();
        const retryCommands = new Subject<string[]>();
        const objects = new Subject<string[]>();
        const logs = new Subject<{ count: number; result: { initiator: string }[] }>();
        const findLogs = jasmine.createSpy('findLogs').and.returnValue(logs);
        const getCommandTypes = jasmine.createSpy('getCommandTypes').and.returnValues(commands, retryCommands);
        TestBed.configureTestingModule({
            imports: [AuditModule],
            providers: [
                provideRouter([]),
                { provide: ConfigService, useValue: { pageSize: 20 } },
                { provide: ActivatedRoute, useValue: { queryParams: of({ userId: 'audit-user' }) } },
                {
                    provide: AuditRemoteService,
                    useValue: {
                        getCommandTypes: () => defer(getCommandTypes),
                        getObjectTypes: () => objects,
                        findLogs,
                    },
                },
            ],
        });
        spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
        const fixture = TestBed.createComponent(AuditComponent);
        const page: HTMLElement = fixture.nativeElement;
        fixture.detectChanges();

        expect(page.querySelector<HTMLInputElement>('#audit-user').value).toBe('audit-user');
        expect(page.querySelector('thead')).toBeNull();
        expect(page.querySelector('mat-progress-bar')).not.toBeNull();
        expect(page.querySelector('.table-state')).toBeNull();
        expect(findLogs).not.toHaveBeenCalled();

        commands.error(new Error('Filter options unavailable'));
        fixture.detectChanges();
        expect(page.querySelector('mat-progress-bar')).toBeNull();
        page.querySelector<HTMLButtonElement>('[role="alert"] button').click();
        fixture.detectChanges();
        expect(page.querySelector('mat-progress-bar')).not.toBeNull();

        retryCommands.next(['CREATE']);
        objects.next(['TEMPLATE']);
        fixture.detectChanges();

        expect(findLogs).toHaveBeenCalledOnceWith(
            jasmine.objectContaining({
                searchValue: 'audit-user%',
                size: 20,
                commandTypes: ['CREATE'],
                objectTypes: ['TEMPLATE'],
            })
        );
        expect(page.querySelector('mat-progress-bar')).not.toBeNull();

        logs.next({ count: 1, result: [{ initiator: 'audit-user' }] });
        logs.complete();
        fixture.detectChanges();

        expect(page.querySelector('thead')).not.toBeNull();
        expect(page.querySelector('tbody').textContent).toContain('audit-user');
        expect(page.querySelector('mat-progress-bar')).toBeNull();
    });

    it('starts a new page sequence when filters change after loading more', () => {
        const initialParams = { userId: 'first-user', dateFrom: '2026-01-01', dateTo: '2026-01-02' };
        const params = new BehaviorSubject<Record<string, string>>(initialParams);
        const insertTime = '2026-01-01T00:00:00Z';
        const findLogs = jasmine
            .createSpy('findLogs')
            .and.returnValues(
                of({ count: 2, result: [{ id: 10, initiator: 'first-user', insertTime }] }),
                of({ count: 2, result: [{ id: 9, initiator: 'next-page', insertTime }] }),
                of({ count: 1, result: [{ id: 8, initiator: 'second-user', insertTime }] })
            );
        TestBed.configureTestingModule({
            imports: [AuditModule],
            providers: [
                provideRouter([]),
                { provide: ConfigService, useValue: { pageSize: 20 } },
                { provide: ActivatedRoute, useValue: { queryParams: params } },
                {
                    provide: AuditRemoteService,
                    useValue: {
                        getCommandTypes: () => of(['CREATE']),
                        getObjectTypes: () => of(['TEMPLATE']),
                        findLogs,
                    },
                },
            ],
        });
        spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
        const fixture = TestBed.createComponent(AuditComponent);
        fixture.detectChanges();

        params.next({
            ...initialParams,
            dateFrom: '2026-01-01T00:00:00.000Z',
            dateTo: '2026-01-02T00:00:00.000Z',
            commandTypes: '["CREATE"]',
            objectTypes: '["TEMPLATE"]',
        });
        fixture.detectChanges();
        expect(findLogs).toHaveBeenCalledTimes(1);

        fixture.componentInstance.loadMore();
        fixture.detectChanges();
        expect(findLogs.calls.mostRecent().args[0]).toEqual(
            jasmine.objectContaining({ lastId: '10', sortFieldValue: insertTime, size: 20 })
        );
        expect(fixture.nativeElement.querySelector('tbody').rows.length).toBe(2);

        params.next({ ...initialParams, userId: 'second-user' });
        fixture.detectChanges();
        expect(findLogs.calls.mostRecent().args[0]).toEqual(
            jasmine.objectContaining({ searchValue: 'second-user%', lastId: null, sortFieldValue: null })
        );
        const rows = fixture.nativeElement.querySelector('tbody');
        expect(rows.rows.length).toBe(1);
        expect(rows.textContent).toContain('second-user');
    });
});
