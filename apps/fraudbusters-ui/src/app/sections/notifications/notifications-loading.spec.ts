import { Type } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';

import { ChannelsComponent } from './components/channels/channels.component';
import { PeriodicalNotificationComponent } from './components/periodical/periodical-notification.component';
import { NotificationsModule } from './notifications.module';
import { NotificationsService } from '../../api/payments/notifications';
import { ConfigService } from '../../config';
import { LoadOnScrollDirective } from '../../shared/directives/load-on-scroll.directive';

describe('Notifications loading', () => {
    const tabs: Type<unknown>[] = [PeriodicalNotificationComponent, ChannelsComponent];
    const scenarios = tabs.flatMap((tab) => [true, false].map((hasRows) => ({ tab, hasRows })));
    for (const { tab, hasRows } of scenarios) {
        it(`shows the loader then ${hasRows ? 'the table' : 'an empty state'} for ${tab.name}`, fakeAsync(() => {
            const response = new Subject<{ result: { name: string }[]; count: number }>();
            TestBed.configureTestingModule({
                imports: [NotificationsModule],
                providers: [
                    provideRouter([]),
                    { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
                    { provide: ConfigService, useValue: { pageSize: 20 } },
                    {
                        provide: NotificationsService,
                        useValue: { getNotifications: () => response, getChannels: () => response },
                    },
                ],
            });
            const fixture = TestBed.createComponent(tab);
            const page: HTMLElement = fixture.nativeElement;
            fixture.detectChanges();

            expect(page.querySelector('input[type="search"]')).not.toBeNull();
            expect(page.querySelector('thead')).toBeNull();
            expect(page.querySelector('mat-progress-bar')).not.toBeNull();
            expect(page.querySelector('.table-state')).toBeNull();

            tick(300);
            const result = hasRows ? [{ name: 'Example' }] : [];
            response.next({ result, count: result.length });
            fixture.detectChanges();

            expect(page.querySelector('mat-progress-bar')).toBeNull();
            if (hasRows) {
                expect(page.querySelector('thead')).not.toBeNull();
                expect(page.querySelector('tbody').textContent).toContain('Example');
            } else {
                expect(page.querySelector('thead')).toBeNull();
                expect(page.querySelector('.table-state').textContent).toContain('found');
            }
        }));
    }

    for (const { tab, cursor } of [
        { tab: ChannelsComponent, cursor: 'channel-cursor' },
        { tab: PeriodicalNotificationComponent, cursor: 42 },
    ]) {
        it(`loads the next page with the server cursor when scrolling in ${tab.name}`, fakeAsync(() => {
            const firstPage = new Subject<{ result: { name: string }[]; continuationId: typeof cursor }>();
            const nextPage = new Subject<{ result: { name: string }[] }>();
            const fetchPage = jasmine.createSpy('fetchPage').and.returnValues(firstPage, nextPage);
            let visibilityChanged: IntersectionObserverCallback;
            const observer = {
                observe: jasmine.createSpy('observe'),
                disconnect: jasmine.createSpy('disconnect'),
                takeRecords: () => [],
            } as unknown as IntersectionObserver;
            spyOn(window, 'IntersectionObserver').and.callFake(function (callback) {
                visibilityChanged = callback;
                return observer;
            });
            TestBed.configureTestingModule({
                imports: [NotificationsModule],
                providers: [
                    provideRouter([]),
                    { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
                    { provide: ConfigService, useValue: { pageSize: 20 } },
                    {
                        provide: NotificationsService,
                        useValue: { getChannels: fetchPage, getNotifications: fetchPage },
                    },
                ],
            });
            const fixture = TestBed.createComponent(tab as Type<unknown>);
            const page: HTMLElement = fixture.nativeElement;
            fixture.detectChanges();
            tick(300);
            firstPage.next({ result: [{ name: 'First row' }], continuationId: cursor });
            fixture.detectChanges();

            const marker = fixture.debugElement.query(By.directive(LoadOnScrollDirective)).nativeElement;
            expect(observer.observe).toHaveBeenCalledWith(marker);
            visibilityChanged([{ isIntersecting: false } as IntersectionObserverEntry], observer);
            tick(300);
            expect(fetchPage).toHaveBeenCalledTimes(1);

            const visible = [{ isIntersecting: true } as IntersectionObserverEntry];
            visibilityChanged(visible, observer);
            visibilityChanged(visible, observer);
            fixture.detectChanges();
            tick(300);
            visibilityChanged(visible, observer);
            tick(300);
            expect(fetchPage).toHaveBeenCalledTimes(2);
            expect(fetchPage.calls.mostRecent().args).toEqual([{ searchValue: '', size: 20, lastId: cursor }]);

            nextPage.next({ result: [{ name: 'Next row' }] });
            fixture.detectChanges();
            expect(page.querySelector('tbody').textContent).toContain('First row');
            expect(page.querySelector('tbody').textContent).toContain('Next row');
            expect(page.contains(marker)).toBeFalse();
            expect(observer.disconnect).toHaveBeenCalled();
        }));
    }
});
