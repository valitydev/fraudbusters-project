import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';

import { AnalyticsComponent } from './analytics.component';
import { AuthGuard, Roles } from '../../auth';
import { BaseAnalyticsComponent } from './components/base/base-analytics.component';

/** The management analytics endpoints accept the same roles. */
const ANALYTICS_ROLES = [Roles.FraudOfficer, Roles.FraudMonitoring];

@NgModule({
    imports: [
        RouterModule.forChild([
            {
                path: '',
                component: AnalyticsComponent,
                canActivate: [AuthGuard],
                data: { roles: ANALYTICS_ROLES },
                children: [
                    {
                        path: 'base',
                        component: BaseAnalyticsComponent,
                        canActivate: [AuthGuard],
                        data: { roles: ANALYTICS_ROLES },
                    },
                    {
                        path: '',
                        redirectTo: 'base',
                        pathMatch: 'full',
                    },
                ],
            },
        ]),
    ],
    exports: [RouterModule],
})
export class AnalyticsRoutingModule {}
