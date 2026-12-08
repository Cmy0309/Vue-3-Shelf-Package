import { getI18nInstance, StatusCodes, useLoading, useMessage } from '@plugin-platform/core-ui';
import { importShelfTitle } from '../api';

/**
 * Imports a provider card (all its refs) and optionally puts it on the shelf with a status. When the library has
 * titles of the same name, onDecision({ name, refs, status, candidates }) lets the page open ImportShelfTitleDialog.
 * Resolves to 'imported', 'decision' or null (nothing was added).
 */
export function useShelfImport({ onImported, onDecision }) {
    const i18n = getI18nInstance();
    const loading = useLoading();
    const message = useMessage();

    const importCard = async (card, status = null) => {
        const refs = (card.refs ?? []).slice(0, 10);
        if (!refs.length) return null;

        loading.show();
        try {
            const result = await importShelfTitle({ refs, status });
            if (result.status !== StatusCodes.SUCCESS) {
                message.error(result.message);

                return null;
            }
            if (result.data.needs_decision) {
                onDecision?.({ name: result.data.name ?? card.name, refs, status, candidates: result.data.candidates ?? [] });

                return 'decision';
            }
            message.success(status ? i18n.global.t('shelf.components.import_shelf_title_dialog.added', { name: card.name }) : i18n.global.t('shelf.components.import_shelf_title_dialog.imported', { name: card.name }));
            onImported?.(result.data, card);

            return 'imported';
        } catch (error) {
            message.error(error?.message || i18n.global.t('shelf.components.import_shelf_title_dialog.import_failed'));
        } finally {
            loading.hide();
        }

        return null;
    };

    return { importCard };
}
