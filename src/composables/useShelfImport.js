import { getI18nInstance, StatusCodes, useConfirmDialog, useLoading, useMessage } from '@plugin-platform/core-ui';
import { importShelfTitle } from '../api';

/**
 * Imports a provider card (all its refs) and optionally puts it on the shelf with a status. When the library has
 * titles of the same name, onDecision({ name, refs, status, candidates }) lets the page open ImportShelfTitleDialog.
 * Resolves to 'imported', 'decision' or null (nothing was added).
 */
// @standard-exception flow.naming: a composable must be named use{X} (composable.structure); the click handlers of Discover, the person page and the preview dialog call its importCard()
export function useShelfImport({ onImported, onDecision }) {
    const i18n = getI18nInstance();
    const confirm = useConfirmDialog();
    const loading = useLoading();
    const message = useMessage();

    const importCard = async (card, status = null) => {
        const refs = (card.refs ?? []).slice(0, 10);
        if (!refs.length) return null;

        if (
            !(await confirm.confirm(
                i18n.global.t('shelf.components.import_shelf_title_dialog.card_confirmation.title'),
                status
                    ? i18n.global.t('shelf.components.import_shelf_title_dialog.card_confirmation.message_shelf', { name: card.name })
                    : i18n.global.t('shelf.components.import_shelf_title_dialog.card_confirmation.message', { name: card.name }),
                { width: 500 },
            ))
        ) {
            message.info(i18n.global.t('shelf.components.import_shelf_title_dialog.card_confirmation.cancel'));

            return null;
        }

        loading.show();
        try {
            const result = await importShelfTitle({ refs, status });
            if (result.status === StatusCodes.SUCCESS) {
                if (result.data.needs_decision) {
                    onDecision?.({ name: result.data.name ?? card.name, refs, status, candidates: result.data.candidates ?? [] });

                    return 'decision';
                }
                message.success(
                    status ? i18n.global.t('shelf.components.import_shelf_title_dialog.added', { name: card.name }) : i18n.global.t('shelf.components.import_shelf_title_dialog.imported', { name: card.name }),
                );
                onImported?.(result.data, card);

                return 'imported';
            } else {
                message.error(result.message);
            }
        } catch (error) {
            message.error(error?.message || i18n.global.t('shelf.components.import_shelf_title_dialog.import_failed'));
        } finally {
            loading.hide();
        }

        return null;
    };

    return { importCard };
}
