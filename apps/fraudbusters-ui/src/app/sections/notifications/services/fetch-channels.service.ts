import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { shareReplay, distinctUntilChanged } from 'rxjs/operators';

import { Channel } from '../../../api/fb-management/swagger-codegen/model/channel';
import { NotificationsService } from '../../../api/payments/notifications';
import { ConfigService } from '../../../config';
import { FetchResultContinuation } from '../../../shared/utils/partial-fetcher/fetch-result-continuation';
import { PartialFetcherContinuation } from '../../../shared/utils/partial-fetcher/partial-fetcher-continuation';

export interface FetchChannelsParams {
    searchValue?: string;
    size?: number;
}

@Injectable()
export class FetchChannelsService extends PartialFetcherContinuation<Channel, FetchChannelsParams> {
    inProgress$ = this.doAction$.pipe(distinctUntilChanged(), shareReplay(1));
    private pageSize = this.configService.pageSize;

    constructor(private notificationsService: NotificationsService, private configService: ConfigService) {
        super();
    }

    protected fetch(params: FetchChannelsParams, lastId?: string): Observable<FetchResultContinuation<Channel>> {
        const { searchValue, size } = params;
        return this.notificationsService.getChannels({
            searchValue: searchValue || '',
            size: size ? size : this.pageSize,
            ...(lastId ? { lastId } : {}),
        });
    }
}
