import { reactive, ref } from 'vue';
import { getI18nInstance, StatusCodes, useMessage } from '@plugin-platform/core-ui';
import { previewShelfTitle } from '../api';

/**
 * Opening a provider card (Discover, a person's other works): the provider's data in ShelfTitlePreviewDialog,
 * nothing saved until the user adds it. A card already in the library opens its title page instead.
 *
 * openTitle(titleId) opens the title page; importCard(card, status) adds the card and returns
 * 'imported', 'decision' (the same-name dialog took over) or null.
 */
export function useShelfTitlePreview({ openTitle, importCard }) {
    const i18n = getI18nInstance();
    const message = useMessage();

    const previewDialogRef = ref();
    const previewDialog = reactive({ visible: false, loading: false, preview: null, card: null });

    const openPreview = async (card) => {
        const refs = (card.refs ?? []).slice(0, 10);
        if (!refs.length) return;
        Object.assign(previewDialog, { visible: true, loading: true, preview: null, card });
        try {
            const result = await previewShelfTitle({ refs });
            // Another card was opened meanwhile.
            if (previewDialog.card !== card) return;
            if (result.status !== StatusCodes.SUCCESS) {
                message.error(result.message);
                previewDialog.visible = false;

                return;
            }
            if (result.data.title_id) {
                previewDialog.visible = false;
                openTitle(result.data.title_id);

                return;
            }
            previewDialog.preview = result.data.preview;
        } catch (error) {
            message.error(error?.message || i18n.global.t('shelf.components.shelf_title_preview_dialog.load_failed'));
            previewDialog.visible = false;
        } finally {
            previewDialog.loading = false;
        }
    };

    /** The dialog's add buttons: closes once the card is added or the same-name decision dialog takes over. */
    const importPreview = async (status) => {
        const card = previewDialog.card;
        if (!card) return;
        if (await importCard(card, status)) previewDialogRef.value?.close();
    };

    return { previewDialogRef, previewDialog, openPreview, importPreview };
}
