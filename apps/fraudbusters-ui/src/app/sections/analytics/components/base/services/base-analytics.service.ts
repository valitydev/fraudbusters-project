import { Injectable } from '@angular/core';
import { Observable, ReplaySubject, forkJoin, of } from 'rxjs';
import { catchError, map, shareReplay, startWith, switchMap } from 'rxjs/operators';

import { AnalyticsOperation, AnalyticsService, SearchBaseAnalyticsParams } from '../../../../../api/analytics';
import { FraudResultSummary } from '../../../../../api/fb-management/swagger-codegen/model/fraudResultSummary';
import { ChartData } from '../../../model/chart-data';

export interface AnalyticsData {
    parameters: SearchBaseAnalyticsParams;
    declineCount: number;
    currency: string;
    checked: number;
    checkedChange: number | null;
    blocked: number;
    ratio: number | null;
    blockedAmount: number;
    chart: ChartData;
    summaries: FraudResultSummary[];
    topDeclines: FraudResultSummary[];
}

export interface AnalyticsState {
    loading?: boolean;
    error?: boolean;
    data?: AnalyticsData;
}

@Injectable()
export class BaseAnalyticsService {
    readonly state$: Observable<AnalyticsState>;

    /** Null clears the page, e.g. when the operation has no currencies to analyse. */
    private readonly parameters$ = new ReplaySubject<SearchBaseAnalyticsParams | null>(1);

    private readonly currencies = new Map<AnalyticsOperation, Observable<string[]>>();
    private lastParameters?: SearchBaseAnalyticsParams;
    /** Shown, dimmed, while the next selection loads, so the page does not collapse. */
    private lastData?: AnalyticsData;

    constructor(private analyticsService: AnalyticsService) {
        this.state$ = this.parameters$.pipe(
            switchMap((params) =>
                !params
                    ? of<AnalyticsState>({})
                    : forkJoin({
                          checked: this.analyticsService.getCheckedCount(params),
                          previousChecked: this.analyticsService
                              .getCheckedCount(this.previousPeriod(params))
                              .pipe(catchError(() => of(null))),
                          blocked: this.analyticsService.getBlockedCount(params),
                          ratio: this.analyticsService.getBlockedRatio(params),
                          blockedAmount: this.analyticsService.getBlockedSum(params),
                          chart: this.analyticsService.getSplitCountRatio(params),
                          summaries: this.analyticsService.getSummary(params),
                      }).pipe(
                          map((result): AnalyticsState => {
                              const summaries = [...(result.summaries ?? [])].sort(
                                  (a, b) => b.summary.count - a.summary.count
                              );
                              const declines = summaries.filter(
                                  (row) => row.status?.toUpperCase() === 'DECLINE' && row.summary.count > 0
                              );
                              const topDeclines = declines.filter((row) => !!row.checkedRule).slice(0, 5);
                              const declineCount = declines.reduce((total, row) => total + row.summary.count, 0);
                              const ratio = Number.isFinite(result.ratio) && result.ratio >= 0 ? result.ratio : null;
                              const chart = this.withTimeSlots(result.chart, params);
                              const checkedChange =
                                  result.previousChecked > 0
                                      ? (result.checked - result.previousChecked) / result.previousChecked
                                      : null;
                              this.lastData = {
                                  ...result,
                                  chart,
                                  checkedChange,
                                  ratio,
                                  currency: params.currency,
                                  parameters: params,
                                  summaries,
                                  declineCount,
                                  topDeclines,
                              };
                              return { data: this.lastData };
                          }),
                          startWith<AnalyticsState>({
                              loading: true,
                              // Another operation's numbers would read as this one's while it loads.
                              data:
                                  this.lastData?.parameters.operation === params.operation ? this.lastData : undefined,
                          }),
                          catchError(() => of({ error: true } as const))
                      )
            ),
            shareReplay({ bufferSize: 1, refCount: true })
        );
    }

    currencies$(operation: AnalyticsOperation): Observable<string[]> {
        if (!this.currencies.has(operation)) {
            this.currencies.set(
                operation,
                this.analyticsService.getCurrencies(operation).pipe(shareReplay({ bufferSize: 1, refCount: true }))
            );
        }
        return this.currencies.get(operation);
    }

    search(params: SearchBaseAnalyticsParams): void {
        this.lastParameters = params;
        this.parameters$.next(params);
    }

    clear(): void {
        this.lastParameters = undefined;
        this.lastData = undefined;
        this.parameters$.next(null);
    }

    retry(): void {
        if (this.lastParameters) {
            this.parameters$.next(this.lastParameters);
        }
    }

    private previousPeriod(params: SearchBaseAnalyticsParams): SearchBaseAnalyticsParams {
        const from = Date.parse(params.fromTime.replace(' ', 'T') + 'Z');
        const to = Date.parse(params.toTime.replace(' ', 'T') + 'Z');
        const day = 24 * 60 * 60 * 1000;
        const shift = (Math.floor(to / day) - Math.floor(from / day) + 1) * day;
        const format = (time: number) => new Date(time - shift).toISOString().slice(0, 19).replace('T', ' ');
        return { ...params, fromTime: format(from), toTime: format(to) };
    }

    private withTimeSlots(chart: ChartData, params: SearchBaseAnalyticsParams): ChartData {
        const hourly = params.splitUnit === 'hour';
        if (!chart.series.some((series) => series.data.some((point) => point.y != null))) {
            return { ...chart, series: [] };
        }
        if ((!hourly && params.splitUnit !== 'day') || !chart.series.length) {
            return chart;
        }
        const step = (hourly ? 1 : 24) * 60 * 60 * 1000;
        const slotStart = (time: string) => Math.floor(Date.parse(time.replace(' ', 'T') + 'Z') / step) * step;
        const first = slotStart(params.fromTime);
        const last = slotStart(params.toTime);
        const dates = Array.from({ length: (last - first) / step + 1 }, (_, index) => first + index * step);
        const crossesMidnight = params.fromTime.slice(0, 10) !== params.toTime.slice(0, 10);
        const formatter = new Intl.DateTimeFormat('en-GB', {
            ...(!hourly || crossesMidnight ? ({ day: 'numeric', month: 'short' } as const) : {}),
            ...(hourly ? ({ hour: '2-digit', minute: '2-digit' } as const) : {}),
            timeZone: 'UTC',
        });
        return {
            ...chart,
            categorical: true,
            series: chart.series.map((series) => {
                const byDate = new Map(series.data.map((point) => [new Date(point.x).getTime(), point]));
                return {
                    ...series,
                    data: dates.map((date) => ({ y: null, ...byDate.get(date), x: formatter.format(date) })),
                };
            }),
        };
    }
}
