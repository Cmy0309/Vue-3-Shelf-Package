<template>
    <!-- Create or edit one season and its episodes (data.season null = new season). -->
    <Dialog
        ref="dialogRef"
        v-model="dialogVisible"
        width="80%"
        :title="form.id ? $t('shelf.components.edit_shelf_season_dialog.title_edit') : $t('shelf.components.edit_shelf_season_dialog.title_create')"
        @close="handleCloseDialog"
    >
        <ShelfSeasonDetailsForm ref="formRef" v-model="form" name="edit_shelf_season" :release-status-options="options.release_status ?? []" />
        <h4>{{ $t('shelf.components.edit_shelf_season_dialog.units') }}</h4>
        <ShelfUnitTable ref="tableRef" v-model="units" :variant-options="options.unit_variant ?? []" />
        <template #footer>
            <TinyButton v-if="form.id" @click="handleDeleteClick">{{ $t('shelf.components.edit_shelf_season_dialog.buttons.delete') }}</TinyButton>
            <TinyButton type="primary" @click="handleSaveClick">{{ $t('shelf.components.edit_shelf_season_dialog.buttons.save') }}</TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { provide, ref, watch } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { Dialog, FormFieldConfigKey, getI18nInstance, StatusCodes, useConfirmDialog, useLoading, useMessage, useResettableRef } from '@plugin-platform/core-ui';
import ShelfSeasonDetailsForm from '../Form/ShelfSeasonDetailsForm.vue';
import ShelfUnitTable from '../Table/ShelfUnitTable.vue';
import { useShelfOptions } from '../../composables';
import { deleteShelfSeason, saveShelfSeason } from '../../api';

const emit = defineEmits(['success', 'close']);

const props = defineProps({
    // { title_id, season (detail season with units) | null, next_season_no }
    data: { type: [Object, null], default: null, required: true },
});

const i18n = getI18nInstance();
const loading = useLoading();
const message = useMessage();
const confirm = useConfirmDialog();
const { options, loadOptions } = useShelfOptions();

const dialogVisible = defineModel();
const dialogRef = ref();
const formRef = ref();
const tableRef = ref();
const units = ref([]);

const { state: formConfig, reset: resetFormConfig } = useResettableRef({});
provide(FormFieldConfigKey, formConfig);

const { state: form, reset: resetForm } = useResettableRef({
    id: null,
    title_id: null,
    season_no: 1,
    name: '',
    release_status: 'ongoing',
    unit_count: null,
    released_up_to: null,
    first_release_date: null,
    release_note: '',
});

/** API datetime (ISO) to the value of an <input type="datetime-local">, in local time. */
const toLocalInput = (value) => {
    if (!value) return '';
    const date = new Date(value);
    const pad = (number) => String(number).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const initData = () => {
    const season = props.data?.season;
    form.value = {
        id: season?.id ?? null,
        title_id: props.data?.title_id,
        season_no: season?.season_no ?? props.data?.next_season_no ?? 1,
        name: season?.name ?? '',
        release_status: season?.release_status ?? 'ongoing',
        unit_count: season?.unit_count ?? null,
        released_up_to: season?.released_up_to ?? null,
        first_release_date: season?.first_release_date ?? null,
        release_note: season?.release_note ?? '',
    };
    units.value = (season?.units ?? []).map((unit) => ({
        id: unit.id,
        unit_no: unit.unit_no,
        label: unit.label ?? '',
        name: unit.name ?? '',
        variant: unit.variant ?? 'regular',
        release_at: toLocalInput(unit.release_at),
        length_minutes: unit.length_value && unit.length_unit === 'second' ? Math.round(unit.length_value / 60) : null,
    }));
};

const handleSaveClick = async (event) => {
    event?.preventDefault();

    try {
        await formRef.value?.validate();
        await tableRef.value?.validate();
    } catch {
        message.error(i18n.global.t('shelf.components.edit_shelf_season_dialog.validation_failed'));

        return;
    }

    if (!(await confirm.confirm(i18n.global.t('shelf.components.edit_shelf_season_dialog.confirmation.title'), i18n.global.t('shelf.components.edit_shelf_season_dialog.confirmation.message'), { width: 500 }))) {
        message.info(i18n.global.t('shelf.components.edit_shelf_season_dialog.confirmation.cancel'));

        return;
    }

    loading.show();

    try {
        const payload = {
            ...form.value,
            units: units.value.map((unit) => ({
                id: unit.id ?? null,
                unit_no: unit.unit_no === '' || unit.unit_no === null ? null : Number(unit.unit_no),
                label: unit.label || null,
                name: unit.name || null,
                variant: unit.variant || 'regular',
                counts_toward_progress: (unit.variant || 'regular') === 'regular',
                release_at: unit.release_at ? new Date(unit.release_at).toISOString() : null,
                length_value: unit.length_minutes ? Number(unit.length_minutes) * 60 : null,
                length_unit: unit.length_minutes ? 'second' : null,
            })),
        };
        const result = await saveShelfSeason(payload);

        if (result.status === StatusCodes.SUCCESS) {
            emit('success');
            message.success(result.message);
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.edit_shelf_season_dialog.save_failed'));
    } finally {
        loading.hide();
    }
};

const handleDeleteClick = async () => {
    if (
        !(await confirm.confirm(i18n.global.t('shelf.components.edit_shelf_season_dialog.delete_confirmation.title'), i18n.global.t('shelf.components.edit_shelf_season_dialog.delete_confirmation.message'), {
            width: 500,
        }))
    ) {
        message.info(i18n.global.t('shelf.components.edit_shelf_season_dialog.delete_confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await deleteShelfSeason({ id: form.value.id });
        if (result.status === StatusCodes.SUCCESS) {
            emit('success');
            message.success(result.message);
            dialogRef.value?.close();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.edit_shelf_season_dialog.delete_failed'));
    } finally {
        loading.hide();
    }
};

const handleCloseDialog = () => {
    resetFormConfig();
    resetForm();
    units.value = [];
    emit('close');
};

watch(
    () => dialogVisible.value,
    (isOpen) => {
        if (isOpen) {
            loadOptions();
            initData();
        }
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped></style>
