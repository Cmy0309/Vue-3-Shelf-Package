<template>
    <Dialog ref="dialogRef" v-model="dialogVisible" :title="$t('shelf.components.create_shelf_title_dialog.title')" @close="handleCloseDialog">
        <ShelfTitleDetailsForm ref="formRef" v-model="form" name="create_shelf_title" />
        <template #footer>
            <TinyButton type="primary" @click="handleCreateClick">
                {{ $t('shelf.components.create_shelf_title_dialog.buttons.create') }}
            </TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { provide, ref, watch } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { Dialog, filterEditableFormData, FormFieldConfigKey, getI18nInstance, resolveFormFieldConfig, StatusCodes, useConfirmDialog, useLoading, useMessage, useResettableRef } from '@plugin-platform/core-ui';
import ShelfTitleDetailsForm from '../Form/ShelfTitleDetailsForm.vue';
import { createShelfTitle, getShelfTitleFrontendConfig } from '../../api';

const emit = defineEmits(['success', 'close']);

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
    category: 'video',
    type: null,
    name: '',
    original_name: '',
    release_status: 'ongoing',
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
});

const initDataAccess = async () => {
    try {
        const result = await getShelfTitleFrontendConfig();
        if (result.status === StatusCodes.SUCCESS) {
            formConfig.value = resolveFormFieldConfig(result.data, formConfig.value);
        }
    } catch {
        formConfig.value = {};
    }
};

const handleCreateClick = async (event) => {
    event?.preventDefault();

    try {
        await formRef.value?.validate();
    } catch {
        message.error(i18n.global.t('shelf.components.create_shelf_title_dialog.validation_failed'));

        return;
    }

    if (!(await confirm.confirm(i18n.global.t('shelf.components.create_shelf_title_dialog.confirmation.title'), i18n.global.t('shelf.components.create_shelf_title_dialog.confirmation.message'), { width: 500 }))) {
        message.info(i18n.global.t('shelf.components.create_shelf_title_dialog.confirmation.cancel'));

        return;
    }

    loading.show();

    try {
        const result = await createShelfTitle(filterEditableFormData(form.value, formConfig.value));

        if (result.status === StatusCodes.SUCCESS) {
            emit('success', result.data);
            message.success(result.message);
            resetForm();
            resetFormConfig();
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.create_shelf_title_dialog.create_failed'));
    } finally {
        loading.hide();
    }
};

const handleCloseDialog = () => {
    resetFormConfig();
    resetForm();
    emit('close');
};

watch(
    () => dialogVisible.value,
    (isOpen) => {
        if (isOpen) initDataAccess();
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped></style>
