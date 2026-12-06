import { checkPermission, registerDashboardWidget, registerRouteComponents } from '@plugin-platform/core-ui';

export function bootShelfPlugin() {
    // Keys are the components of the backend config/_widgets.php.
    registerDashboardWidget({
        'Shelf/ShelfContinueWidget': {
            component: () => import('./components/Dashboard/ShelfContinueWidget.vue'),
            permission: () => checkPermission('shelf_record:list'),
        },
        'Shelf/ShelfReleasesWidget': {
            component: () => import('./components/Dashboard/ShelfReleasesWidget.vue'),
            permission: () => checkPermission('shelf_record:list'),
        },
    });

    // Keys are the components of the backend config/_permissions.php.
    registerRouteComponents({
        ShelfHomeView: () => import('./views/ShelfHomeView.vue'),
        ShelfDiscoverView: () => import('./views/ShelfDiscoverView.vue'),
        ShelfCalendarView: () => import('./views/ShelfCalendarView.vue'),
        ShelfTitleView: () => import('./views/ShelfTitleView.vue'),
        ShelfTitleDetailView: () => import('./views/ShelfTitleDetailView.vue'),
        ShelfPersonView: () => import('./views/ShelfPersonView.vue'),
        ShelfReleaseReportView: () => import('./views/ShelfReleaseReportView.vue'),
        ShelfValueMapView: () => import('./views/ShelfValueMapView.vue'),
        ShelfSyncRunView: () => import('./views/ShelfSyncRunView.vue'),
    });
}
