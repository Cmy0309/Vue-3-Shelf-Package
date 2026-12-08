<template>
    <Dialog ref="dialogRef" v-model="dialogVisible" width="40%" :title="$t('shelf.components.edit_shelf_value_map_dialog.title')" @close="handleCloseDialog">
        <Form ref="formRef" v-model="form" :rules="rules" name="edit_shelf_value_map" layout="vertical" :label-col="{ span: 24 }" :wrapper-col="{ span: 24 }">
            <FormItem :label="$t('shelf.components.edit_shelf_value_map_dialog.form.source.label')">
                <strong>{{ data?.provider }} · {{ data?.external_value }}</strong>
                <span v-if="data?.external_label">({{ data.external_label }})</span>
            </FormItem>
            <FormItem name="status" :label="$t('shelf.components.edit_shelf_value_map_dialog.form.status.label')">
                <ARadioGroup v-model:value="form.status" button-style="solid" option-type="button" :options="options.status ?? []" />
            </FormItem>
            <!-- @standard-exception code.rawEnumCompare: compares the user's own radio choice in this form (mapped needs a dictionary value); no backend row field applies -->
            <FormItem v-if="form.status === 'mapped'" name="dictionary_value" :label="$t('shelf.components.edit_shelf_value_map_dialog.form.dictionary_value.label')">
                <ASelect v-model:value="form.dictionary_value" :options="getOptionItems(options[data?.kind])" show-search option-filter-prop="label" />
            </FormItem>
        </Form>
        <template #footer>
            <TinyButton type="primary" @click="handleSaveClick">{{ $t('shelf.components.edit_shelf_value_map_dialog.buttons.save') }}</TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { computed, provide, ref, watch } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { RadioGroup as ARadioGroup, Select as ASelect } from 'ant-design-vue';
import { Dialog, filterEditableFormData, Form, FormFieldConfigKey, FormItem, getI18nInstance, getOptionItems, StatusCodes, useConfirmDialog, useLoading, useMessage, useResettableRef } from '@plugin-platform/core-ui';
import { editShelfValueMap } from '../../api';

const emit = defineEmits(['success', 'close']);

const props = defineProps({
    data: { type: [Object, null], default: null, required: true },
    options: { type: Object, default: () => ({}) },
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

const form = ref({ id: null, status: 'mapped', dictionary_value: null });

const rules = computed(() => ({
    status: [{ required: true, message: i18n.global.t('shelf.components.edit_shelf_value_map_dialog.rules.status_required') }],
    dictionary_value: [{ required: true, message: i18n.global.t('shelf.components.edit_shelf_value_map_dialog.rules.dictionary_value_required') }],
}));

const handleSaveClick = async (event) => {
    event?.preventDefault();

    try {
        await formRef.value?.validate();
    } catch {
        message.error(i18n.global.t('shelf.components.edit_shelf_value_map_dialog.validation_failed'));

        return;
    }

    if (!(await confirm.confirm(i18n.global.t('shelf.components.edit_shelf_value_map_dialog.confirmation.title'), i18n.global.t('shelf.components.edit_shelf_value_map_dialog.confirmation.message'), { width: 500 }))) {
        message.info(i18n.global.t('shelf.components.edit_shelf_value_map_dialog.confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await editShelfValueMap(filterEditableFormData(form.value, formConfig.value));
        if (result.status === StatusCodes.SUCCESS) {
            emit('success');
            message.success(result.message);
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.edit_shelf_value_map_dialog.save_failed'));
    } finally {
        loading.hide();
    }
};

const handleCloseDialog = () => {
    resetFormConfig();
    emit('close');
};

watch(
    () => dialogVisible.value,
    (isOpen) => {
        if (isOpen) form.value = { id: props.data?.id ?? null, status: props.data?.status === 'pending' ? 'mapped' : props.data?.status, dictionary_value: props.data?.dictionary_value ?? null };
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped></style>
