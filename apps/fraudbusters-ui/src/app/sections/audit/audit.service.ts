import { DatePipe } from '@angular/common';
import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { BehaviorSubject, combineLatest, Observable, of, ReplaySubject, Subject } from 'rxjs';
import {
    catchError,
    debounceTime,
    distinctUntilChanged,
    finalize,
    map,
    startWith,
    switchMap,
    tap,
} from 'rxjs/operators';

import { Filter } from './model/filter';
import { AuditRemoteService } from '../../api/audit';
import { CommandAudit } from '../../api/fb-management/swagger-codegen/model/commandAudit';
import { ConfigService } from '../../config';
import { DateFormat } from '../../shared/constants/date-format';
import { SortOrder } from '../../shared/constants/sort-order';
import { ErrorHandlerService } from '../../shared/services/utils/error-handler.service';

@Injectable()
export class AuditService {
    searchFilter$ = new ReplaySubject<Filter>(1);
    searchField$ = new Subject<string>();

    sort$ = new BehaviorSubject<SortOrder>(SortOrder.Desc);
    loadMoreAction$ = new Subject<boolean>();

    commandsTypes$: Observable<string[]>;
    objectsTypes$: Observable<string[]>;
    logs$: Observable<CommandAudit[]>;

    isLoadMore$ = new BehaviorSubject<boolean>(false);
    inProgress$ = new BehaviorSubject<boolean>(false);

    count = 0;

    constructor(
        private errorHandlerService: ErrorHandlerService,
        private snackBar: MatSnackBar,
        private auditRemoteService: AuditRemoteService,
        private router: Router,
        public datepipe: DatePipe,
        private config: ConfigService
    ) {
        this.commandsTypes$ = auditRemoteService.getCommandTypes();
        this.objectsTypes$ = auditRemoteService.getObjectTypes();

        this.searchField$
            .pipe(
                debounceTime(500),
                tap((value) => {
                    this.mergeQueryParam({
                        userId: value,
                    });
                })
            )
            .subscribe();

        const criteria$ = this.searchFilter$.pipe(
            map((filter) => ({
                searchValue: filter.user + '%',
                objectTypes: filter.objectTypes,
                commandTypes: filter.commandTypes,
                from: this.datepipe.transform(filter.from, DateFormat._yyyyMMDdHHMmSs),
                to: this.datepipe.transform(filter.to, DateFormat._yyyyMMDdHHMmSs),
            })),
            distinctUntilChanged((before, after) => JSON.stringify(before) === JSON.stringify(after))
        );
        this.logs$ = combineLatest([criteria$, this.sort$]).pipe(
            switchMap(([criteria, sortOrder]) => {
                let logs: CommandAudit[] = [];
                return this.loadMoreAction$.pipe(
                    startWith(false),
                    switchMap((append) => {
                        const last = append ? logs[logs.length - 1] : undefined;
                        this.inProgress$.next(true);
                        return this.auditRemoteService
                            .findLogs({
                                ...criteria,
                                sortOrder,
                                size: this.config.pageSize,
                                lastId: last?.id == null ? null : String(last.id),
                                sortFieldValue: last?.insertTime == null ? null : String(last.insertTime),
                            })
                            .pipe(
                                map(({ result, count }) => {
                                    const page = result ?? [];
                                    logs = last ? logs.concat(page) : page;
                                    this.count = count;
                                    this.isLoadMore$.next(page.length > 0 && logs.length < count);
                                    return logs;
                                }),
                                catchError((error) => {
                                    this.errorHandlerService.handleError(error, this.snackBar);
                                    if (!last) {
                                        logs = [];
                                        this.count = 0;
                                        this.isLoadMore$.next(false);
                                    }
                                    return of(logs);
                                }),
                                finalize(() => this.inProgress$.next(false))
                            );
                    })
                );
            })
        );
    }

    mergeQueryParam(params: Record<string, unknown>): void {
        this.router.navigate([], {
            queryParams: params,
            queryParamsHandling: 'merge',
        });
    }
}
