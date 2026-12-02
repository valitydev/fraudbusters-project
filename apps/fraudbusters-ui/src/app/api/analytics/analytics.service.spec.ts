import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AnalyticsService } from './analytics.service';
import { RiskSeriesMapperService } from './riskSeriesMapper.service';
import { SearchBaseAnalyticsParams } from './searchBaseAnalyticsParams';
import { ConfigService } from '../../config';

describe('AnalyticsService', () => {
    const period = {
        fromTime: '2026-11-19 00:00:00',
        toTime: '2026-11-25 23:59:59',
        currency: 'RUB',
        splitUnit: 'day',
    };
    let service: AnalyticsService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                AnalyticsService,
                RiskSeriesMapperService,
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: ConfigService, useValue: { fbManagementEndpoint: '/management' } },
            ],
        });
        service = TestBed.inject(AnalyticsService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('scopes payouts by party and wallet', () => {
        const params: SearchBaseAnalyticsParams = {
            ...period,
            operation: 'payouts',
            partyId: 'party-1',
            scopeId: 'wallet-1',
        };
        let blocked: number;
        service.getBlockedCount(params).subscribe((count) => (blocked = count));

        const request = http.expectOne((req) => req.url === '/management/analytics/fraud-payouts/blocked/count');
        expect(request.request.params.get('partyId')).toBe('party-1');
        expect(request.request.params.get('walletId')).toBe('wallet-1');
        expect(request.request.params.get('currency')).toBe('RUB');
        expect(request.request.params.has('merchantId')).toBeFalse();
        expect(request.request.params.has('shopId')).toBeFalse();
        expect(request.request.params.has('operation')).toBeFalse();
        request.flush({ count: 3 });
        expect(blocked).toBe(3);
    });

    it('keeps the payment endpoints and their merchant and shop filters', () => {
        service.getSummary({ ...period, operation: 'payments', partyId: 'party-1', scopeId: 'shop-1' }).subscribe();

        const request = http.expectOne((req) => req.url === '/management/analytics/fraud-payments/results/summary');
        expect(request.request.params.get('merchantId')).toBe('party-1');
        expect(request.request.params.get('shopId')).toBe('shop-1');
        expect(request.request.params.has('walletId')).toBeFalse();
        request.flush({ result: [] });
    });

    it('omits empty scope filters', () => {
        service.getCheckedCount({ ...period, operation: 'payouts' }).subscribe();

        const request = http.expectOne((req) => req.url === '/management/analytics/fraud-payouts/count');
        expect(request.request.params.has('partyId')).toBeFalse();
        expect(request.request.params.has('walletId')).toBeFalse();
        request.flush({ count: 0 });
    });

    it('reads the currencies of each operation', () => {
        service.getCurrencies('payments').subscribe();
        service.getCurrencies('payouts').subscribe();

        http.expectOne('/management/analytics/currencies').flush({ result: ['RUB'] });
        http.expectOne('/management/analytics/fraud-payouts/currencies').flush({ result: ['USD'] });
    });
});
