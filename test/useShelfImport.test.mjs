import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The composable imports core-ui and the api (browser modules); it runs here with both stubbed.
const source = readFileSync(new URL('../src/composables/useShelfImport.js', import.meta.url), 'utf8')
    .replace(/^import[\s\S]*?;\r?\n/gm, '')
    .replace('export function useShelfImport', 'return function useShelfImport');

const StatusCodes = { SUCCESS: 20000 };

function mount({ response, onImported, onDecision, confirmed = true } = {}) {
    const calls = { requests: [], success: [], error: [], info: [], loading: [], confirms: [] };
    const i18n = { global: { t: (key, values) => (values ? `${key} ${JSON.stringify(values)}` : key) } };
    const importShelfTitle = async (payload) => {
        calls.requests.push(payload);
        if (response instanceof Error) throw response;

        return response;
    };
    const factory = new Function('getI18nInstance', 'StatusCodes', 'useConfirmDialog', 'useLoading', 'useMessage', 'importShelfTitle', source);
    const useShelfImport = factory(
        () => i18n,
        StatusCodes,
        () => ({
            confirm: async (title, text) => {
                calls.confirms.push([title, text]);

                return confirmed;
            },
        }),
        () => ({ show: () => calls.loading.push('show'), hide: () => calls.loading.push('hide') }),
        () => ({ success: (text) => calls.success.push(text), error: (text) => calls.error.push(text), info: (text) => calls.info.push(text) }),
        importShelfTitle,
    );

    return { ...useShelfImport({ onImported, onDecision }), calls };
}

const card = { name: 'Frieren', refs: Array.from({ length: 12 }, (_, index) => ({ provider: 'tmdb', id: index })) };

test('a card without refs is not imported', async () => {
    const { importCard, calls } = mount();

    assert.equal(await importCard({ name: 'Empty', refs: [] }), null);
    assert.equal(calls.requests.length, 0);
    assert.deepEqual(calls.loading, []);
    assert.deepEqual(calls.confirms, []);
});

test('a cancelled confirmation imports nothing', async () => {
    const { importCard, calls } = mount({ confirmed: false });

    assert.equal(await importCard(card, 'interested'), null);
    assert.equal(calls.requests.length, 0);
    assert.deepEqual(calls.loading, []);
    assert.deepEqual(calls.info, ['shelf.components.import_shelf_title_dialog.card_confirmation.cancel']);
});

test('an imported card sends at most 10 refs, reports success and calls onImported', async () => {
    const imported = [];
    const { importCard, calls } = mount({ response: { status: StatusCodes.SUCCESS, data: { id: 7, status: 'imported' } }, onImported: (data, from) => imported.push([data, from]) });

    assert.equal(await importCard(card, 'interested'), 'imported');
    assert.equal(calls.requests[0].refs.length, 10);
    assert.equal(calls.requests[0].status, 'interested');
    assert.deepEqual(calls.success, ['shelf.components.import_shelf_title_dialog.added {"name":"Frieren"}']);
    assert.deepEqual(imported, [[{ id: 7, status: 'imported' }, card]]);
    assert.deepEqual(calls.loading, ['show', 'hide']);
    assert.deepEqual(calls.confirms, [['shelf.components.import_shelf_title_dialog.card_confirmation.title', 'shelf.components.import_shelf_title_dialog.card_confirmation.message_shelf {"name":"Frieren"}']]);
});

test('without a status the card is only added to the library', async () => {
    const { importCard, calls } = mount({ response: { status: StatusCodes.SUCCESS, data: { id: 7 } } });

    assert.equal(await importCard(card), 'imported');
    assert.equal(calls.requests[0].status, null);
    assert.deepEqual(calls.success, ['shelf.components.import_shelf_title_dialog.imported {"name":"Frieren"}']);
    assert.deepEqual(calls.confirms, [['shelf.components.import_shelf_title_dialog.card_confirmation.title', 'shelf.components.import_shelf_title_dialog.card_confirmation.message {"name":"Frieren"}']]);
});

test('titles of the same name hand the decision to onDecision', async () => {
    const decisions = [];
    const candidates = [{ id: 1, name: 'Frieren' }];
    const { importCard, calls } = mount({ response: { status: StatusCodes.SUCCESS, data: { status: 'needs_decision', needs_decision: true, candidates } }, onDecision: (decision) => decisions.push(decision) });

    assert.equal(await importCard(card, 'completed'), 'decision');
    assert.equal(decisions.length, 1);
    assert.equal(decisions[0].name, 'Frieren');
    assert.equal(decisions[0].status, 'completed');
    assert.equal(decisions[0].refs.length, 10);
    assert.deepEqual(decisions[0].candidates, candidates);
    assert.deepEqual(calls.success, []);
});

test('a refused or failed import shows the error and returns null', async () => {
    const refused = mount({ response: { status: 40000, message: 'Not allowed' } });
    assert.equal(await refused.importCard(card), null);
    assert.deepEqual(refused.calls.error, ['Not allowed']);

    const failed = mount({ response: new Error('') });
    assert.equal(await failed.importCard(card), null);
    assert.deepEqual(failed.calls.error, ['shelf.components.import_shelf_title_dialog.import_failed']);
    assert.deepEqual(failed.calls.loading, ['show', 'hide']);
});
