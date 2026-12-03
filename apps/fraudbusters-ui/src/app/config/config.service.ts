import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { BASE_CONFIG } from './config';

export interface AppConfig {
    fbManagementEndpoint: string;
    pageSize: number;
    notificationChannelLimit?: number;
    /** Username of the Telegram bot that sends notifications; shown when a Telegram channel is set up. */
    telegramBotUsername?: string;
}

@Injectable()
export class ConfigService extends BASE_CONFIG {
    constructor(private http: HttpClient) {
        super();
    }

    async init({ configUrl }: { configUrl: string }) {
        const appConfig = await firstValueFrom(this.http.get<AppConfig>(configUrl));
        for (const [name, config] of Object.entries(appConfig)) {
            this[name] = config;
        }
    }
}
