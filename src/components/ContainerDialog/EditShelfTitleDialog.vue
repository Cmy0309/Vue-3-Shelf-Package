<template>
    <Dialog ref="dialogRef" v-model="dialogVisible" :title="$t('shelf.components.edit_shelf_title_dialog.title')" @close="handleCloseDialog">
        <ShelfTitleDetailsForm ref="formRef" v-model="form" name="edit_shelf_title" />
        <template #footer>
            <TinyButton type="primary" :disabled="!loaded" @click="handleEditClick">
                {{ $t('shelf.components.edit_shelf_title_dialog.buttons.edit') }}
            </TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { provide, ref, watch } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { Dialog, filterEditableFormData, FormFieldConfigKey, getI18nInstance, resolveFormFieldConfig, StatusCodes, useConfirmDialog, useLoading, useMessage, useResettableRef } from '@plugin-platform/core-ui';
import ShelfTitleDetailsForm from '../Form/ShelfTitleDetailsForm.vue';
import { editShelfTitle, getEditShelfTitleById } from '../../api';

const emit = defineEmits(['success', 'close']);

const props = defineProps({
    data: { type: [Object, null], default: null, required: true },
});

const i18n = getI18nInstance();
const loading = useLoading();
const message = useMessage();
const confirm = useConfirmDialog();

const dialogVisible = defineModel();
const dialogRef = ref();
const formRef = ref();

const { state: formConfig, reset: resetFormConfig } = useResettableRef({});
provide(FormFieldConfigKey, formConfig);

const { state: form, reset: resetForm } = useResettableRef({
    id: null,
    category: 'video',
    type: null,
    name: '',
    original_name: '',
    release_status: null,
    country: null,
    language: null,
    genres: [],
    first_release_date: null,
    end_date: null,
    year: null,
    total_units: null,
    length_value: null,
    length_unit: null,
    summary: '',
    field_sources: {},
    unlock_fields: [],
});

const EDITABLE = [
    'id',
    'category',
    'type',
    'name',
    'original_name',
    'release_status',
    'country',
    'language',
    'genres',
    'first_release_date',
    'end_date',
    'year',
    'total_units',
    'length_value',
    'length_unit',
    'summary',
    'field_sources',
];

// Opening the dialog can start the load more than once, and a late answer must not replace a form the user has already
// changed. A record is loaded once per opening, only the latest load fills the form, Edit stays disabled until it has,
// and closing the dialog drops any pending answer.
const loaded = ref(false);
let loadSequence = 0;
let loadedId = null;

const resetLoad = () => {
    loadSequence++;
    loadedId = null;
    loaded.value = false;
    loading.hide();
};

const initData = async (id) => {
    if (!id || id === loadedId) return;

    const sequence = ++loadSequence;
    loadedId = id;
    loaded.value = false;
    loading.show();

    try {
        const result = await getEditShelfTitleById({ id });
        if (sequence !== loadSequence || !dialogVisible.value) return;

        if (result.status === StatusCodes.SUCCESS) {
            const title = result.data.title ?? {};
            form.value = { ...Object.fromEntries(EDITABLE.map((field) => [field, title[field] ?? form.value[field]])), unlock_fields: [] };
            formConfig.value = resolveFormFieldConfig(result.data, formConfig.value);
            loaded.value = true;
        } else {
            message.error(result.message);
            dialogVisible.value = false;
        }
    } catch (error) {
        if (sequence !== loadSequence || !dialogVisible.value) return;
        message.error(error?.message || i18n.global.t('shelf.components.edit_shelf_title_dialog.load_failed'));
        dialogVisible.value = false;
    } finally {
        if (sequence === loadSequence) loading.hide();
    }
};

const handleEditClick = async (event) => {
    event?.preventDefault();
    if (!loaded.value) return;

    try {
        await formRef.value?.validate();
    } catch {
        message.error(i18n.global.t('shelf.components.edit_shelf_title_dialog.validation_failed'));

        return;
    }

    if (!(await confirm.confirm(i18n.global.t('shelf.components.edit_shelf_title_dialog.confirmation.title'), i18n.global.t('shelf.components.edit_shelf_title_dialog.confirmation.message'), { width: 500 }))) {
        message.info(i18n.global.t('shelf.components.edit_shelf_title_dialog.confirmation.cancel'));

        return;
    }

    loading.show();

    try {
        const { field_sources: _sources, ...payload } = form.value;
        const result = await editShelfTitle(filterEditableFormData(payload, formConfig.value));

        if (result.status === StatusCodes.SUCCESS) {
            emit('success');
            message.success(result.message);
            resetForm();
            resetFormConfig();
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.edit_shelf_title_dialog.edit_failed'));
    } finally {
        loading.hide();
    }
};

const handleCloseDialog = () => {
    resetLoad();
    resetFormConfig();
    resetForm();
    emit('close');
};

watch(
    () => dialogVisible.value,
    async (isOpen) => {
        if (!isOpen) {
            resetLoad();
            return;
        }

        if (props.data?.id) {
            await initData(props.data.id);
        }
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped></style>
