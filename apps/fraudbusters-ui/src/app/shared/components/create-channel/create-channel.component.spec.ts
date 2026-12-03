import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

import { CreateChannelComponent } from './create-channel.component';
import { ChannelService } from './services/channel.service';
import { NotificationsService } from '../../../api/payments/notifications';
import { ConfigService } from '../../../config';

describe('CreateChannelComponent', () => {
    let component: CreateChannelComponent;
    let http: HttpTestingController;
    let config: { fbManagementEndpoint: string; pageSize: number; telegramBotUsername?: string };
    let router: Router;
    let snackBar: MatSnackBar;
    let cdr: ChangeDetectorRef;

    const createComponent = () =>
        new CreateChannelComponent(
            router,
            new ChannelService(new FormBuilder(), TestBed.inject(NotificationsService)),
            snackBar,
            cdr,
            TestBed.inject(ConfigService)
        );

    beforeEach(() => {
        config = { fbManagementEndpoint: '/api', pageSize: 20, telegramBotUsername: '@fb_test_bot' };
        router = jasmine.createSpyObj<Router>('Router', ['navigate']);
        snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
        cdr = jasmine.createSpyObj<ChangeDetectorRef>('ChangeDetectorRef', ['markForCheck']);
        TestBed.configureTestingModule({
            providers: [
                NotificationsService,
                { provide: ConfigService, useValue: config },
                provideHttpClient(withInterceptorsFromDi()),
                provideHttpClientTesting(),
            ],
        });
        http = TestBed.inject(HttpTestingController);
        component = createComponent();
    });

    afterEach(() => http.verify());

    it('offers mail and telegram channel types', () => {
        expect(component.channelTypes).toEqual(['mail', 'telegram']);
    });

    it('switches the destination placeholder with the selected type', () => {
        expect(component.isTelegram).toBeFalse();
        expect(component.destinationPlaceholder).toContain('@example.com');
        component.form.controls.type.setValue('telegram');
        expect(component.isTelegram).toBeTrue();
        expect(component.destinationPlaceholder).toContain('-100');
    });

    it('takes the Telegram bot from the config without the leading @', () => {
        expect(component.telegramBot).toBe('fb_test_bot');
    });

    it('leaves the Telegram bot empty when the config does not set it', () => {
        delete config.telegramBotUsername;
        expect(createComponent().telegramBot).toBe('');
    });

    it('saves a telegram channel with its type', () => {
        component.form.setValue({ name: 'risk-chat', type: 'telegram', destination: '-1001234567890' });

        component.saveChannel();

        const request = http.expectOne((req) => req.method === 'POST');
        expect(request.request.body).toEqual(
            jasmine.objectContaining({ name: 'risk-chat', type: 'telegram', destination: '-1001234567890' })
        );
        request.flush({});
    });
});
