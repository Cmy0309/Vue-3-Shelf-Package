import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reactive, ref } from 'vue';

// The composable imports core-ui and the api (browser modules); it runs here with both stubbed.
const source = readFileSync(new URL('../src/composables/useShelfTitlePreview.js', import.meta.url), 'utf8')
    .replace(/^import[\s\S]*?;\r?\n/gm, '')
    .replace('export function useShelfTitlePreview', 'return function useShelfTitlePreview');

const StatusCodes = { SUCCESS: 20000 };

function mount({ respond, importResult = 'imported' } = {}) {
    const calls = { requests: [], errors: [], opened: [], imported: [], closed: 0 };
    const i18n = { global: { t: (key) => key } };
    const previewShelfTitle = (payload) => {
        calls.requests.push(payload);

        return respond(payload);
    };
    const factory = new Function('reactive', 'ref', 'getI18nInstance', 'StatusCodes', 'useMessage', 'previewShelfTitle', source);
    const useShelfTitlePreview = factory(
        reactive,
        ref,
        () => i18n,
        StatusCodes,
        () => ({ error: (text) => calls.errors.push(text) }),
        previewShelfTitle,
    );
    const state = useShelfTitlePreview({
        openTitle: (id) => calls.opened.push(id),
        importCard: async (card, status) => {
            calls.imported.push([card, status]);

            return importResult;
        },
    });
    state.previewDialogRef.value = { close: () => calls.closed++ };

    return { ...state, calls };
}

// The pages pass cards from their reactive lists, as reactive objects.
const card = reactive({ name: 'Frieren', refs: Array.from({ length: 12 }, (_, index) => ({ provider: 'tmdb', id: index })) });

test('a card without refs opens nothing', async () => {
    const { openPreview, previewDialog, calls } = mount({ respond: async () => ({}) });

    await openPreview({ refs: [] });

    assert.equal(calls.requests.length, 0);
    assert.equal(previewDialog.visible, false);
});

test('the preview of a new card is shown with at most 10 refs requested', async () => {
    const preview = { name: 'Frieren' };
    const { openPreview, previewDialog, calls } = mount({ respond: async () => ({ status: StatusCodes.SUCCESS, data: { preview } }) });

    await openPreview(card);

    assert.equal(calls.requests[0].refs.length, 10);
    assert.equal(previewDialog.visible, true);
    assert.equal(previewDialog.loading, false);
    assert.deepEqual(previewDialog.preview, preview);
    assert.equal(previewDialog.card, card);
});

test('a card already in the library opens its title page instead', async () => {
    const { openPreview, previewDialog, calls } = mount({ respond: async () => ({ status: StatusCodes.SUCCESS, data: { title_id: 42 } }) });

    await openPreview(card);

    assert.deepEqual(calls.opened, [42]);
    assert.equal(previewDialog.visible, false);
});

test('a refused or failed preview shows the error and closes the dialog', async () => {
    const refused = mount({ respond: async () => ({ status: 40000, message: 'Not found' }) });
    await refused.openPreview(card);
    assert.deepEqual(refused.calls.errors, ['Not found']);
    assert.equal(refused.previewDialog.visible, false);

    const failed = mount({
        respond: async () => {
            throw new Error('');
        },
    });
    await failed.openPreview(card);
    assert.deepEqual(failed.calls.errors, ['shelf.components.shelf_title_preview_dialog.load_failed']);
    assert.equal(failed.previewDialog.visible, false);
    assert.equal(failed.previewDialog.loading, false);
});

test('an answer for a card opened earlier is ignored', async () => {
    let resolveFirst;
    const answers = [new Promise((resolve) => (resolveFirst = resolve)), Promise.resolve({ status: StatusCodes.SUCCESS, data: { preview: { name: 'Second' } } })];
    const { openPreview, previewDialog } = mount({ respond: () => answers.shift() });

    const first = openPreview(card);
    await openPreview(reactive({ name: 'Second', refs: [{ provider: 'tmdb', id: 99 }] }));
    resolveFirst({ status: StatusCodes.SUCCESS, data: { preview: { name: 'First' } } });
    await first;

    assert.deepEqual(previewDialog.preview, { name: 'Second' });
});

test('adding from the preview closes the dialog only when the card was added', async () => {
    const added = mount({ respond: async () => ({ status: StatusCodes.SUCCESS, data: { preview: {} } }) });
    await added.openPreview(card);
    await added.importPreview('interested');
    assert.deepEqual(added.calls.imported, [[card, 'interested']]);
    assert.equal(added.calls.closed, 1);

    const notAdded = mount({ respond: async () => ({ status: StatusCodes.SUCCESS, data: { preview: {} } }), importResult: null });
    await notAdded.openPreview(card);
    await notAdded.importPreview('completed');
    assert.equal(notAdded.calls.closed, 0);
});
