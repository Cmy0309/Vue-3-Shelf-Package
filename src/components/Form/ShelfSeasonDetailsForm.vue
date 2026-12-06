<template>
    <Form ref="formRef" v-model="form" :rules="rules" :name="name" layout="vertical" :label-col="{ span: 24 }" :wrapper-col="{ span: 24 }">
        <div class="shelf_season_form_row">
            <FormItem name="season_no" :label="$t('shelf.components.shelf_season_details_form.form.season_no.label')">
                <AInputNumber v-model:value="form.season_no" :min="0" :max="1000" style="width: 100%" />
            </FormItem>
            <FormItem name="name" :label="$t('shelf.components.shelf_season_details_form.form.name.label')">
                <AInput v-model:value="form.name" :placeholder="$t('shelf.components.shelf_season_details_form.form.name.placeholder')" />
            </FormItem>
            <FormItem name="release_status" :label="$t('shelf.components.shelf_season_details_form.form.release_status.label')">
                <ASelect v-model:value="form.release_status" :options="releaseStatusOptions" />
            </FormItem>
        </div>
        <div class="shelf_season_form_row">
            <FormItem name="unit_count" :label="$t('shelf.components.shelf_season_details_form.form.unit_count.label')">
                <AInputNumber v-model:value="form.unit_count" :min="0" :max="5000" style="width: 100%" />
            </FormItem>
            <FormItem name="released_up_to" :label="$t('shelf.components.shelf_season_details_form.form.released_up_to.label')">
                <AInputNumber v-model:value="form.released_up_to" :min="0" :max="5000" style="width: 100%" />
            </FormItem>
            <FormItem name="first_release_date" :label="$t('shelf.components.shelf_season_details_form.form.first_release_date.label')">
                <ADatePicker v-model:value="form.first_release_date" value-format="YYYY-MM-DD" style="width: 100%" />
            </FormItem>
        </div>
        <FormItem name="release_note" :label="$t('shelf.components.shelf_season_details_form.form.release_note.label')">
            <AInput v-model:value="form.release_note" :placeholder="$t('shelf.components.shelf_season_details_form.form.release_note.placeholder')" />
        </FormItem>
    </Form>
</template>

<script setup>
import { computed, inject, ref } from 'vue';
import { DatePicker as ADatePicker, Input as AInput, InputNumber as AInputNumber, Select as ASelect } from 'ant-design-vue';
import { Form, FormFieldConfigKey, FormItem, getI18nInstance, removeDisabledFormRules } from '@plugin-platform/core-ui';

defineProps({
    name: { type: String, required: true },
    releaseStatusOptions: { type: Array, default: () => [] },
});

const i18n = getI18nInstance();
const formFieldConfig = inject(FormFieldConfigKey, ref({}));
const form = defineModel();
const formRef = ref();

const rules = computed(() =>
    removeDisabledFormRules(
        {
            season_no: [{ required: true, message: i18n.global.t('shelf.components.shelf_season_details_form.rules.season_no.required') }],
            name: [{ max: 255, message: i18n.global.t('shelf.components.shelf_season_details_form.rules.name.max', { max: 255 }), trigger: 'change' }],
            release_note: [{ max: 500, message: i18n.global.t('shelf.components.shelf_season_details_form.rules.release_note.max', { max: 500 }), trigger: 'change' }],
        },
        formFieldConfig.value,
    ),
);

const validate = async () => {
    await formRef.value.validate();
};

defineExpose({ validate });
</script>

<style lang="scss" scoped>
.shelf_season_form_row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
}
</style>
