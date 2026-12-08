<template>
    <!-- "It is out up to episode N": an editor accepts the report on the Release Reports page. -->
    <Dialog ref="dialogRef" v-model="dialogVisible" width="40%" :title="$t('shelf.components.report_shelf_release_dialog.title')" @close="handleCloseDialog">
        <Form ref="formRef" v-model="form" :rules="rules" name="report_shelf_release" layout="vertical" :label-col="{ span: 24 }" :wrapper-col="{ span: 24 }">
            <FormItem name="season_id" :label="$t('shelf.components.report_shelf_release_dialog.form.season.label')">
                <ASelect v-model:value="form.season_id" :options="seasonOptions" />
            </FormItem>
            <FormItem name="reported_up_to" :label="$t('shelf.components.report_shelf_release_dialog.form.reported_up_to.label')">
                <AInputNumber v-model:value="form.reported_up_to" :min="minimum" :max="5000" style="width: 100%" />
            </FormItem>
        </Form>
        <template #footer>
            <TinyButton type="primary" @click="handleSendClick">{{ $t('shelf.components.report_shelf_release_dialog.buttons.send') }}</TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { InputNumber as AInputNumber, Select as ASelect } from 'ant-design-vue';
import { Dialog, Form, FormItem, getI18nInstance, StatusCodes, useConfirmDialog, useLoading, useMessage, useResettableRef } from '@plugin-platform/core-ui';
import { createShelfReleaseReport } from '../../api';

const emit = defineEmits(['success', 'close']);

const props = defineProps({
    // { seasons: detail seasons, season_id: preselected }
    data: { type: [Object, null], default: null, required: true },
});

const i18n = getI18nInstance();
const loading = useLoading();
const message = useMessage();
const confirm = useConfirmDialog();

const dialogVisible = defineModel();
const dialogRef = ref();
const formRef = ref();

const { state: form, reset: resetForm } = useResettableRef({ season_id: null, reported_up_to: null });

const seasons = computed(() => props.data?.seasons ?? []);

const seasonOptions = computed(() =>
    seasons.value.map((season) => ({
        value: season.id,
        label: `${season.name || i18n.global.t('shelf.components.report_shelf_release_dialog.season', { no: season.season_no })} (${season.released_up_to ?? 0}/${season.unit_count ?? '?'})`,
    })),
);

const minimum = computed(() => Number(seasons.value.find((season) => season.id === form.value.season_id)?.released_up_to ?? 0) + 1);

const rules = computed(() => ({
    season_id: [{ required: true, message: i18n.global.t('shelf.components.report_shelf_release_dialog.rules.season_required') }],
    reported_up_to: [{ required: true, message: i18n.global.t('shelf.components.report_shelf_release_dialog.rules.reported_up_to_required') }],
}));

const handleSendClick = async (event) => {
    event?.preventDefault();

    try {
        await formRef.value?.validate();
    } catch {
        message.error(i18n.global.t('shelf.components.report_shelf_release_dialog.validation_failed'));

        return;
    }

    if (!(await confirm.confirm(i18n.global.t('shelf.components.report_shelf_release_dialog.confirmation.title'), i18n.global.t('shelf.components.report_shelf_release_dialog.confirmation.message'), { width: 500 }))) {
        message.info(i18n.global.t('shelf.components.report_shelf_release_dialog.confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await createShelfReleaseReport(form.value);
        if (result.status === StatusCodes.SUCCESS) {
            emit('success');
            message.success(result.message);
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.report_shelf_release_dialog.send_failed'));
    } finally {
        loading.hide();
    }
};

const handleCloseDialog = () => {
    resetForm();
    emit('close');
};

watch(
    () => dialogVisible.value,
    (isOpen) => {
        if (isOpen) {
            form.value.season_id = props.data?.season_id ?? seasons.value[seasons.value.length - 1]?.id ?? null;
            form.value.reported_up_to = minimum.value;
        }
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped></style>
