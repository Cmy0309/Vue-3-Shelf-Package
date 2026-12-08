import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ref } from 'vue';

// The composable imports core-ui and the api (browser modules); it runs here with both stubbed.
const source = readFileSync(new URL('../src/composables/useShelfOptions.js', import.meta.url), 'utf8')
    .replace(/^import[\s\S]*?;\r?\n/gm, '')
    .replace('export function useShelfOptions', 'return function useShelfOptions');

const StatusCodes = { SUCCESS: 20000 };

// Each call loads a fresh copy of the module, so the shared options start empty.
function load({ permissions = ['shelf_title:list'], responses = [] } = {}) {
    const requests = [];
    const getShelfTitleOptions = () => {
        requests.push(true);
        const response = responses.shift();

        return response instanceof Error ? Promise.reject(response) : Promise.resolve(response);
    };
    const factory = new Function('ref', 'checkPermission', 'getOptionItems', 'StatusCodes', 'getShelfTitleOptions', source);
    const useShelfOptions = factory(
        ref,
        (permission) => permissions.includes(permission),
        // Core keeps each item as sent (conditions included).
        (group) => group.options,
        StatusCodes,
        getShelfTitleOptions,
    );

    return { useShelfOptions, requests };
}

test('dictionary groups become plain option arrays, other values are kept', async () => {
    const { useShelfOptions } = load({
        responses: [
            {
                status: StatusCodes.SUCCESS,
                data: {
                    country: { key: 'country', depends_on: null, options: [{ label: 'Japan', value: 'jp' }] },
                    type: { key: 'shelf_title_type', depends_on: ['category'], options: [{ label: 'Anime', value: 'anime', conditions: { category: 'video' } }] },
                    category: [{ label: 'Video', value: 'video' }],
                },
            },
        ],
    });
    const { options, loadOptions } = useShelfOptions();

    await loadOptions();

    assert.deepEqual(options.value.country, [{ label: 'Japan', value: 'jp' }]);
    assert.deepEqual(options.value.type, [{ label: 'Anime', value: 'anime', conditions: { category: 'video' } }]);
    assert.deepEqual(options.value.category, [{ label: 'Video', value: 'video' }]);
});

test('the options are loaded once and shared by every caller', async () => {
    const { useShelfOptions, requests } = load({ responses: [{ status: StatusCodes.SUCCESS, data: { category: [] } }] });

    await Promise.all([useShelfOptions().loadOptions(), useShelfOptions().loadOptions()]);
    await useShelfOptions().loadOptions();

    assert.equal(requests.length, 1);
    assert.deepEqual(useShelfOptions().options.value, { category: [] });
});

test('without a shelf_title permission nothing is requested', async () => {
    const { useShelfOptions, requests } = load({ permissions: [] });

    const result = await useShelfOptions().loadOptions();

    assert.equal(requests.length, 0);
    assert.deepEqual(result, {});
});

test('a failed or empty answer is asked once more, then gives empty options', async () => {
    const { useShelfOptions, requests } = load({ responses: [new Error('aborted'), { status: 50000, message: 'Failed' }] });

    const result = await useShelfOptions().loadOptions();

    assert.equal(requests.length, 2);
    assert.deepEqual(result, {});
});

test('the retry recovers when the second answer succeeds', async () => {
    const { useShelfOptions, requests } = load({ responses: [new Error('aborted'), { status: StatusCodes.SUCCESS, data: { category: [{ label: 'Video', value: 'video' }] } }] });

    const result = await useShelfOptions().loadOptions();

    assert.equal(requests.length, 2);
    assert.deepEqual(result, { category: [{ label: 'Video', value: 'video' }] });
});
