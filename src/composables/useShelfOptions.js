import { ref } from 'vue';
import { checkPermission, StatusCodes } from '@plugin-platform/core-ui';
import { getShelfTitleOptions } from '../api';

// Enum and dictionary options of the catalogue (getShelfTitleOptions), loaded once per page load and shared by the pages.
const options = ref({});
let pending = null;

export function useShelfOptions() {
    const loadOptions = async () => {
        if (Object.keys(options.value).length) return options.value;
        if (!['shelf_title:list', 'shelf_title:view', 'shelf_title:create', 'shelf_title:edit'].some((permission) => checkPermission(permission))) return options.value;

        pending ??= getShelfTitleOptions()
            .then((result) => {
                options.value = result.status === StatusCodes.SUCCESS ? (result.data ?? {}) : {};
            })
            .catch(() => {
                options.value = {};
            })
            .finally(() => {
                pending = null;
            });
        await pending;

        return options.value;
    };

    return { options, loadOptions };
}
