<template>
    <!-- Shown when the library already has titles of the same name: import as a new title or add the sources to one. -->
    <Dialog ref="dialogRef" v-model="dialogVisible" :title="$t('shelf.components.import_shelf_title_dialog.title')" @close="handleCloseDialog">
        <p>{{ $t('shelf.components.import_shelf_title_dialog.message', { name: data?.name ?? '' }) }}</p>
        <ARadioGroup v-model:value="selectedId" class="shelf_import_candidates">
            <ARadio v-for="candidate in data?.candidates ?? []" :key="candidate.id" :value="candidate.id" class="shelf_import_candidate">
                <img v-if="candidate.poster_url" :src="candidate.poster_url" :alt="candidate.name" referrerpolicy="no-referrer" />
                <span>
                    <strong>{{ candidate.name }}</strong>
                    <span v-if="candidate.year">({{ candidate.year }})</span>
                    <span v-if="candidate.original_name" class="shelf_import_candidate_original">{{ candidate.original_name }}</span>
                </span>
            </ARadio>
        </ARadioGroup>
        <template #footer>
            <TinyButton @click="handleImportClick('new')">{{ $t('shelf.components.import_shelf_title_dialog.buttons.new') }}</TinyButton>
            <TinyButton type="primary" :disabled="!selectedId" @click="handleImportClick('merge')">{{ $t('shelf.components.import_shelf_title_dialog.buttons.merge') }}</TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { ref, watch } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { Radio as ARadio, RadioGroup as ARadioGroup } from 'ant-design-vue';
import { Dialog, getI18nInstance, StatusCodes, useConfirmDialog, useLoading, useMessage } from '@plugin-platform/core-ui';
import { importShelfTitle } from '../../api';

const emit = defineEmits(['success', 'close']);

const props = defineProps({
    // { name, refs, status, candidates }
    data: { type: [Object, null], default: null, required: true },
});

const i18n = getI18nInstance();
const loading = useLoading();
const message = useMessage();
const confirm = useConfirmDialog();

const dialogVisible = defineModel();
const dialogRef = ref();
const selectedId = ref(null);

const handleImportClick = async (decision) => {
    if (!(await confirm.confirm(i18n.global.t('shelf.components.import_shelf_title_dialog.confirmation.title'), i18n.global.t('shelf.components.import_shelf_title_dialog.confirmation.message'), { width: 500 }))) {
        message.info(i18n.global.t('shelf.components.import_shelf_title_dialog.confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await importShelfTitle({
            refs: props.data.refs,
            status: props.data.status ?? null,
            decision,
            merge_title_id: decision === 'merge' ? selectedId.value : null,
        });
        if (result.status === StatusCodes.SUCCESS) {
            emit('success', result.data);
            message.success(i18n.global.t('shelf.components.import_shelf_title_dialog.imported'));
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.import_shelf_title_dialog.import_failed'));
    } finally {
        loading.hide();
    }
};

const handleCloseDialog = () => {
    selectedId.value = null;
    emit('close');
};

watch(
    () => dialogVisible.value,
    (isOpen) => {
        if (isOpen) selectedId.value = props.data?.candidates?.[0]?.id ?? null;
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped>
.shelf_import_candidates {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.shelf_import_candidate {
    display: flex;
    align-items: center;

    img {
        width: 40px;
        height: 60px;
        margin-right: 8px;
        object-fit: cover;
        border-radius: 4px;
        vertical-align: middle;
    }
}

.shelf_import_candidate_original {
    display: block;
    font-size: 12px;
    color: #888;
}
</style>
