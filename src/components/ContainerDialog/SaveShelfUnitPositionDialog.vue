<template>
    <!-- Where you stopped inside an episode, in minutes (stored in seconds). Reaching the end marks it watched. -->
    <Dialog ref="dialogRef" v-model="dialogVisible" width="36%" :title="$t('shelf.components.save_shelf_unit_position_dialog.title', { label: unitLabel })" @close="handleCloseDialog">
        <Form ref="formRef" v-model="form" :rules="rules" name="save_shelf_unit_position" layout="vertical" :label-col="{ span: 24 }" :wrapper-col="{ span: 24 }">
            <FormItem name="position_minutes" :label="$t('shelf.components.save_shelf_unit_position_dialog.form.position.label')">
                <AInputNumber v-model:value="form.position_minutes" :min="0" :max="100000" style="width: 100%" />
            </FormItem>
            <FormItem name="length_minutes" :label="$t('shelf.components.save_shelf_unit_position_dialog.form.length.label')">
                <AInputNumber v-model:value="form.length_minutes" :min="1" :max="100000" style="width: 100%" />
            </FormItem>
        </Form>
        <template #footer>
            <TinyButton type="primary" @click="handleSaveClick">{{ $t('shelf.components.save_shelf_unit_position_dialog.buttons.save') }}</TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { InputNumber as AInputNumber } from 'ant-design-vue';
import { Dialog, Form, FormItem, getI18nInstance, StatusCodes, useConfirmDialog, useLoading, useMessage } from '@plugin-platform/core-ui';
import { saveShelfUnitPosition } from '../../api';

const emit = defineEmits(['success', 'close']);

const props = defineProps({
    // { run_id, unit, log, default_length (seconds) }
    data: { type: [Object, null], default: null, required: true },
});

const i18n = getI18nInstance();
const loading = useLoading();
const message = useMessage();
const confirm = useConfirmDialog();

const dialogVisible = defineModel();
const dialogRef = ref();
const formRef = ref();
const form = ref({ position_minutes: null, length_minutes: null });

const unitLabel = computed(() => props.data?.unit?.label || (props.data?.unit?.unit_no ? `EP${props.data.unit.unit_no}` : ''));

const rules = computed(() => ({
    position_minutes: [{ required: true, message: i18n.global.t('shelf.components.save_shelf_unit_position_dialog.rules.position_required') }],
}));

const handleSaveClick = async (event) => {
    event?.preventDefault();

    try {
        await formRef.value?.validate();
    } catch {
        return;
    }

    if (
        !(await confirm.confirm(i18n.global.t('shelf.components.save_shelf_unit_position_dialog.confirmation.title'), i18n.global.t('shelf.components.save_shelf_unit_position_dialog.confirmation.message'), {
            width: 500,
        }))
    ) {
        message.info(i18n.global.t('shelf.components.save_shelf_unit_position_dialog.confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await saveShelfUnitPosition({
            run_id: props.data.run_id,
            unit_id: props.data.unit.id,
            position_value: Math.round(form.value.position_minutes * 60),
            position_unit: 'second',
            length_value: form.value.length_minutes ? Math.round(form.value.length_minutes * 60) : null,
        });
        if (result.status === StatusCodes.SUCCESS) {
            emit('success', result.data);
            message.success(i18n.global.t('shelf.components.save_shelf_unit_position_dialog.saved'));
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.save_shelf_unit_position_dialog.save_failed'));
    } finally {
        loading.hide();
    }
};

const handleCloseDialog = () => {
    emit('close');
};

watch(
    () => dialogVisible.value,
    (isOpen) => {
        if (!isOpen) return;
        const log = props.data?.log;
        const length = log?.length_value ?? (props.data?.unit?.length_unit === 'second' ? props.data.unit.length_value : null) ?? props.data?.default_length ?? null;
        form.value = {
            position_minutes: log?.position_value ? Math.round(log.position_value / 60) : null,
            length_minutes: length ? Math.round(length / 60) : null,
        };
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped></style>
