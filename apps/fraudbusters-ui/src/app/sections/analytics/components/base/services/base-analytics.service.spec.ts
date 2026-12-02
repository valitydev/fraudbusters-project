import { Observable, of, Subject } from 'rxjs';

import { AnalyticsState, BaseAnalyticsService } from './base-analytics.service';
import { AnalyticsService, SearchBaseAnalyticsParams } from '../../../../../api/analytics';

describe('BaseAnalyticsService', () => {
    const params: SearchBaseAnalyticsParams = {
        operation: 'payments',
        fromTime: '2026-11-19 00:00:00',
        toTime: '2026-11-25 23:59:59',
        currency: 'RUB',
        splitUnit: 'day',
    };

    function analyticsSpy(checked: () => Observable<number>) {
        const analytics = jasmine.createSpyObj<AnalyticsService>('AnalyticsService', [
            'getCurrencies',
            'getCheckedCount',
            'getBlockedCount',
            'getBlockedRatio',
            'getBlockedSum',
            'getSplitCountRatio',
            'getSummary',
        ]);
        analytics.getCurrencies.and.returnValue(of(['RUB']));
        analytics.getCheckedCount.and.callFake(checked);
        analytics.getBlockedCount.and.returnValue(of(0));
        analytics.getBlockedRatio.and.returnValue(of(0));
        analytics.getBlockedSum.and.returnValue(of(0));
        analytics.getSplitCountRatio.and.returnValue(of({ currency: 'RUB', series: [] }));
        analytics.getSummary.and.returnValue(of([]));
        return analytics;
    }

    it('keeps the previous data on screen while the next selection loads', () => {
        const checked = new Subject<number>();
        const analytics = analyticsSpy(() => checked);
        const service = new BaseAnalyticsService(analytics);
        const states: AnalyticsState[] = [];
        service.state$.subscribe((state) => states.push(state));

        service.search(params);
        expect(states[states.length - 1]).toEqual({ loading: true, data: undefined });
        checked.next(4);
        checked.complete();
        const loaded = states[states.length - 1];
        expect(loaded.loading).toBeFalsy();
        expect(loaded.data?.checked).toBe(4);

        service.search({ ...params, currency: 'USD' });
        expect(states[states.length - 1]).toEqual({ loading: true, data: loaded.data });
    });

    it('does not show the other operation while the switched one loads', () => {
        const checked = new Subject<number>();
        const service = new BaseAnalyticsService(analyticsSpy(() => checked));
        const states: AnalyticsState[] = [];
        service.state$.subscribe((state) => states.push(state));

        service.search(params);
        checked.next(4);
        checked.complete();
        expect(states[states.length - 1].data?.parameters.operation).toBe('payments');

        service.search({ ...params, operation: 'payouts' });
        expect(states[states.length - 1]).toEqual({ loading: true, data: undefined });
    });

    it('clears the page when an operation has nothing to analyse', () => {
        const service = new BaseAnalyticsService(analyticsSpy(() => of(4)));
        const states: AnalyticsState[] = [];
        service.state$.subscribe((state) => states.push(state));

        service.search(params);
        service.clear();
        expect(states[states.length - 1]).toEqual({});
    });
});
