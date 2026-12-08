<template>
    <!-- Merge a duplicate into this title: its sources, seasons, credits, pictures and everyone's records move here. -->
    <Dialog ref="dialogRef" v-model="dialogVisible" width="40%" :title="$t('shelf.components.merge_shelf_titles_dialog.title')" @close="handleCloseDialog">
        <p>{{ $t('shelf.components.merge_shelf_titles_dialog.message', { name: keptName }) }}</p>
        <ASelect
            v-model:value="mergeTitleId"
            v-loading="searching"
            show-search
            :filter-option="false"
            :options="candidates"
            :placeholder="$t('shelf.components.merge_shelf_titles_dialog.placeholder')"
            style="width: 100%"
            @search="handleSearch"
        />
        <template #footer>
            <TinyButton type="primary" :disabled="!mergeTitleId" @click="handleMergeClick">{{ $t('shelf.components.merge_shelf_titles_dialog.buttons.merge') }}</TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { ref, watch } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { Select as ASelect } from 'ant-design-vue';
import { Dialog, getI18nInstance, StatusCodes, useConfirmDialog, useLoading, useMessage } from '@plugin-platform/core-ui';
import { getShelfTitleById, getShelfTitleList, mergeShelfTitles } from '../../api';

const emit = defineEmits(['success', 'close']);

const props = defineProps({
    // The kept title: { id, name }.
    data: { type: [Object, null], default: null, required: true },
});

const i18n = getI18nInstance();
const loading = useLoading();
const message = useMessage();
const confirm = useConfirmDialog();

const dialogVisible = defineModel();
const dialogRef = ref();
const mergeTitleId = ref(null);
const candidates = ref([]);
const searching = ref(false);
// The kept title's name; opened from a link only the id is known, so it is fetched.
const keptName = ref('');
let searchTimer = null;

const handleSearch = (keyword) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
        searching.value = true;
        try {
            // The name or original name contains the text (the list's search filters).
            const text = String(keyword ?? '').trim();
            const filters = text ? { $or: [{ name: { $contains: text } }, { original_name: { $contains: text } }] } : {};
            const result = await getShelfTitleList({ filters, pageNumber: 1, pageSize: 20 });
            candidates.value =
                result.status === StatusCodes.SUCCESS
                    ? (result.data.titles ?? []).filter((title) => title.id !== props.data?.id).map((title) => ({ value: title.id, label: `${title.name}${title.year ? ` (${title.year})` : ''} #${title.id}` }))
                    : [];
        } catch {
            candidates.value = [];
        } finally {
            searching.value = false;
        }
    }, 300);
};

const handleMergeClick = async () => {
    if (!(await confirm.confirm(i18n.global.t('shelf.components.merge_shelf_titles_dialog.confirmation.title'), i18n.global.t('shelf.components.merge_shelf_titles_dialog.confirmation.message'), { width: 500 }))) {
        message.info(i18n.global.t('shelf.components.merge_shelf_titles_dialog.confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await mergeShelfTitles({ keep_title_id: props.data.id, merge_title_id: mergeTitleId.value });
        if (result.status === StatusCodes.SUCCESS) {
            emit('success');
            message.success(result.message);
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.merge_shelf_titles_dialog.merge_failed'));
    } finally {
        loading.hide();
    }
};

const handleCloseDialog = () => {
    mergeTitleId.value = null;
    candidates.value = [];
    emit('close');
};

const initData = async () => {
    keptName.value = props.data?.name ?? '';
    if (!keptName.value && props.data?.id) {
        try {
            const result = await getShelfTitleById({ id: props.data.id });
            if (result.status === StatusCodes.SUCCESS) keptName.value = result.data.title?.name ?? '';
        } catch {
            keptName.value = '';
        }
    }
    handleSearch(keptName.value);
};

watch(
    () => dialogVisible.value,
    (isOpen) => {
        if (isOpen) initData();
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped></style>
