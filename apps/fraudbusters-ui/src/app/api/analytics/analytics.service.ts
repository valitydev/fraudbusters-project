import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { AnalyticsOperation } from './analytics-operation';
import { RiskSeriesMapperService } from './riskSeriesMapper.service';
import { SearchBaseAnalyticsParams } from './searchBaseAnalyticsParams';
import { ConfigService } from '../../config';
import { ChartData } from '../../sections/analytics/model/chart-data';
import { filterParameters } from '../../shared/utils/filter-params';
import { CountResponse } from '../fb-management/swagger-codegen/model/countResponse';
import { FraudResultListSummaryResponse } from '../fb-management/swagger-codegen/model/fraudResultListSummaryResponse';
import { FraudResultSummary } from '../fb-management/swagger-codegen/model/fraudResultSummary';
import { ListResponse } from '../fb-management/swagger-codegen/model/listResponse';
import { RatioResponse } from '../fb-management/swagger-codegen/model/ratioResponse';
import { SplitRiskScoreCountRatioResponse } from '../fb-management/swagger-codegen/model/splitRiskScoreCountRatioResponse';
import { SumResponse } from '../fb-management/swagger-codegen/model/sumResponse';

const OPERATION_PATHS: Record<AnalyticsOperation, string> = {
    payments: 'fraud-payments',
    payouts: 'fraud-payouts',
};

@Injectable()
export class AnalyticsService {
    private readonly fbAnalyticsUrl = `${this.configService.fbManagementEndpoint}/analytics`;

    constructor(
        private http: HttpClient,
        private configService: ConfigService,
        private riskSeriesMapperService: RiskSeriesMapperService
    ) {}

    getCurrencies(operation: AnalyticsOperation): Observable<string[]> {
        const path = operation === 'payouts' ? `${OPERATION_PATHS.payouts}/currencies` : 'currencies';
        return this.http
            .get<ListResponse>(`${this.fbAnalyticsUrl}/${path}`)
            .pipe(map((response: ListResponse) => response.result));
    }

    getCheckedCount(params: SearchBaseAnalyticsParams): Observable<number> {
        return this.get<CountResponse>(params, 'count').pipe(map((response) => response.count));
    }

    getBlockedCount(params: SearchBaseAnalyticsParams): Observable<number> {
        return this.get<CountResponse>(params, 'blocked/count').pipe(map((response) => response.count));
    }

    getBlockedRatio(params: SearchBaseAnalyticsParams): Observable<number> {
        return this.get<RatioResponse>(params, 'blocked/count/ratio').pipe(map((response) => response.ratio));
    }

    getBlockedSum(params: SearchBaseAnalyticsParams): Observable<number> {
        return this.get<SumResponse>(params, 'blocked/sum').pipe(map((response) => response.sum));
    }

    getSplitCountRatio(params: SearchBaseAnalyticsParams): Observable<ChartData> {
        return this.get<SplitRiskScoreCountRatioResponse>(params, 'scores/split-count/ratio').pipe(
            map((response) => ({ series: this.riskSeriesMapperService.mapSeries(response) } as ChartData))
        );
    }

    getSummary(params: SearchBaseAnalyticsParams): Observable<FraudResultSummary[]> {
        return this.get<FraudResultListSummaryResponse>(params, 'results/summary').pipe(
            map((response) => response.result)
        );
    }

    private get<T>(params: SearchBaseAnalyticsParams, path: string): Observable<T> {
        return this.http.get<T>(`${this.fbAnalyticsUrl}/${OPERATION_PATHS[params.operation]}/${path}`, {
            params: filterParameters(this.queryParams(params)),
        });
    }

    /** Payments are scoped by merchant and shop, payouts by party and wallet. */
    private queryParams({ operation, partyId, scopeId, ...period }: SearchBaseAnalyticsParams) {
        return operation === 'payouts'
            ? { ...period, partyId, walletId: scopeId }
            : { ...period, merchantId: partyId, shopId: scopeId };
    }
}
