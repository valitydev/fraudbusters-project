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

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                NotificationsService,
                { provide: ConfigService, useValue: { fbManagementEndpoint: '/api', pageSize: 20 } },
                provideHttpClient(withInterceptorsFromDi()),
                provideHttpClientTesting(),
            ],
        });
        http = TestBed.inject(HttpTestingController);
        component = new CreateChannelComponent(
            jasmine.createSpyObj<Router>('Router', ['navigate']),
            new ChannelService(new FormBuilder(), TestBed.inject(NotificationsService)),
            jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']),
            jasmine.createSpyObj<ChangeDetectorRef>('ChangeDetectorRef', ['markForCheck'])
        );
    });

    afterEach(() => http.verify());

    it('offers mail and telegram channel types', () => {
        expect(component.channelTypes).toEqual(['mail', 'telegram']);
    });

    it('describes the destination for the selected type', () => {
        expect(component.destinationHelp.hint).toContain('Email');
        component.form.controls.type.setValue('telegram');
        expect(component.destinationHelp.hint).toContain('Telegram chat ID');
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
