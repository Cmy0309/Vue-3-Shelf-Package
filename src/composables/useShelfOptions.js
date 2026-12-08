import { ref } from 'vue';
import { checkPermission, getOptionItems, StatusCodes } from '@plugin-platform/core-ui';
import { getShelfTitleOptions } from '../api';

// Enum and dictionary options of the catalogue (getShelfTitleOptions), loaded once per page load and shared by the pages.
const options = ref({});
let pending = null;

// Dictionary groups come back as { key, depends_on, options, ... }; the pages bind them to selects and label lookups as plain arrays.
const isDictionaryGroup = (value) => value !== null && typeof value === 'object' && Array.isArray(value.options);

function normaliseOptions(data) {
    return Object.fromEntries(
        Object.entries(data).map(([key, value]) => {
            if (isDictionaryGroup(value)) return [key, getOptionItems(value)];
            // `type` is keyed by category, each entry a dictionary group.
            if (key === 'type' && value !== null && typeof value === 'object') {
                return [key, Object.fromEntries(Object.entries(value).map(([category, group]) => [category, getOptionItems(group)]))];
            }

            return [key, value];
        }),
    );
}

// retry: a shared request aborted by another page (it navigated away) leaves no options; ask once more.
async function initOptions(retry = true) {
    if (Object.keys(options.value).length) return options.value;
    if (!['shelf_title:list', 'shelf_title:view', 'shelf_title:create', 'shelf_title:edit'].some((permission) => checkPermission(permission))) return options.value;

    try {
        pending ??= getShelfTitleOptions()
            .then((result) => {
                options.value = result.status === StatusCodes.SUCCESS ? normaliseOptions(result.data ?? {}) : {};
            })
            .catch(() => {
                options.value = {};
            })
            .finally(() => {
                pending = null;
            });
        await pending;
    } catch {
        options.value = {};
    }
    if (retry && !Object.keys(options.value).length) return initOptions(false);

    return options.value;
}

export function useShelfOptions() {
    return { options, loadOptions: initOptions };
}
