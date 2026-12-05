<template>
    <Form ref="formRef" v-model="form" v-loading="loading" :rules="rules" :name="name">
        <FormItem name="category" :label="$t('shelf.components.shelf_title_details_form.form.category.label')">
            <ARadioGroup v-model:value="form.category" button-style="solid" option-type="button" :options="categoryOptions" />
        </FormItem>
        <FormItem name="type" :label="$t('shelf.components.shelf_title_details_form.form.type.label')" :hasFeedback="true">
            <ASelect v-model:value="form.type" :options="typeOptions" :placeholder="$t('shelf.components.shelf_title_details_form.form.type.placeholder')" />
        </FormItem>
        <FormItem name="name" :label="$t('shelf.components.shelf_title_details_form.form.name.label')" :hasFeedback="true">
            <AInput v-model:value="form.name" :placeholder="$t('shelf.components.shelf_title_details_form.form.name.placeholder')" />
        </FormItem>
        <FormItem name="original_name" :label="$t('shelf.components.shelf_title_details_form.form.original_name.label')">
            <AInput v-model:value="form.original_name" :placeholder="$t('shelf.components.shelf_title_details_form.form.original_name.placeholder')" />
        </FormItem>
        <FormItem name="release_status" :label="$t('shelf.components.shelf_title_details_form.form.release_status.label')">
            <ARadioGroup v-model:value="form.release_status" button-style="solid" option-type="button" :options="options.release_status ?? []" />
        </FormItem>
        <FormItem name="country" :label="$t('shelf.components.shelf_title_details_form.form.country.label')">
            <ASelect v-model:value="form.country" :options="options.country ?? []" allow-clear show-search option-filter-prop="label" :placeholder="$t('shelf.components.shelf_title_details_form.form.country.placeholder')" />
        </FormItem>
        <FormItem name="language" :label="$t('shelf.components.shelf_title_details_form.form.language.label')">
            <ASelect v-model:value="form.language" :options="options.language ?? []" allow-clear show-search option-filter-prop="label" :placeholder="$t('shelf.components.shelf_title_details_form.form.language.placeholder')" />
        </FormItem>
        <FormItem name="genres" :label="$t('shelf.components.shelf_title_details_form.form.genres.label')">
            <ASelect v-model:value="form.genres" mode="multiple" :options="options.genre ?? []" allow-clear option-filter-prop="label" :placeholder="$t('shelf.components.shelf_title_details_form.form.genres.placeholder')" />
        </FormItem>
        <FormItem name="first_release_date" :label="$t('shelf.components.shelf_title_details_form.form.first_release_date.label')">
            <ADatePicker v-model:value="form.first_release_date" value-format="YYYY-MM-DD" style="width: 100%" />
        </FormItem>
        <FormItem name="end_date" :label="$t('shelf.components.shelf_title_details_form.form.end_date.label')">
            <ADatePicker v-model:value="form.end_date" value-format="YYYY-MM-DD" style="width: 100%" />
        </FormItem>
        <FormItem name="year" :label="$t('shelf.components.shelf_title_details_form.form.year.label')">
            <AInputNumber v-model:value="form.year" :min="1870" :max="2100" style="width: 100%" />
        </FormItem>
        <FormItem name="total_units" :label="$t('shelf.components.shelf_title_details_form.form.total_units.label')">
            <AInputNumber v-model:value="form.total_units" :min="0" :max="100000" style="width: 100%" />
        </FormItem>
        <!-- Lengths are stored in seconds (length_unit 'second'); the form edits minutes. -->
        <FormItem name="length_value" :label="$t('shelf.components.shelf_title_details_form.form.length_minutes.label')">
            <AInputNumber v-model:value="lengthMinutes" :min="0" :max="10000" style="width: 100%" />
        </FormItem>
        <FormItem name="summary" :label="$t('shelf.components.shelf_title_details_form.form.summary.label')">
            <ATextarea v-model:value="form.summary" :rows="4" />
        </FormItem>
        <FormItem v-if="lockedFields.length" name="unlock_fields" :label="$t('shelf.components.shelf_title_details_form.form.unlock_fields.label')">
            <ACheckboxGroup v-model:value="form.unlock_fields" :options="lockedFields" />
            <div class="shelf_form_hint">{{ $t('shelf.components.shelf_title_details_form.form.unlock_fields.hint') }}</div>
        </FormItem>
    </Form>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue';
import { CheckboxGroup as ACheckboxGroup, DatePicker as ADatePicker, Input as AInput, InputNumber as AInputNumber, RadioGroup as ARadioGroup, Select as ASelect, Textarea as ATextarea } from 'ant-design-vue';
import { Form, FormFieldConfigKey, FormItem, getI18nInstance, removeDisabledFormRules } from '@plugin-platform/core-ui';
import { useShelfOptions } from '../../composables/useShelfOptions';

defineProps({
    name: { type: String, required: true },
});

const i18n = getI18nInstance();
const formFieldConfig = inject(FormFieldConfigKey, ref({}));
const form = defineModel();
const formRef = ref();
const loading = ref(false);
const { options, loadOptions } = useShelfOptions();

// Books and music are later categories: their types come with them.
const categoryOptions = computed(() => (options.value.category ?? []).filter((option) => option.value === 'video'));

const typeOptions = computed(() => options.value.type?.[form.value?.category] ?? []);

const lengthMinutes = computed({
    get: () => (form.value?.length_value ? Math.round(form.value.length_value / 60) : null),
    set: (minutes) => {
        form.value.length_value = minutes ? minutes * 60 : null;
        form.value.length_unit = minutes ? 'second' : null;
    },
});

// Fields typed by hand are locked against provider syncs; ticking one gives it back to the providers.
const lockedFields = computed(() =>
    Object.entries(form.value?.field_sources ?? {})
        .filter(([, source]) => source?.source === 'manual')
        .map(([field]) => ({ value: field, label: i18n.global.te(`shelf.components.shelf_title_details_form.fields.${field}`) ? i18n.global.t(`shelf.components.shelf_title_details_form.fields.${field}`) : field })),
);

watch(
    () => form.value?.category,
    (category, previous) => {
        if (previous && category !== previous) form.value.type = null;
    },
);

const rules = computed(() =>
    removeDisabledFormRules(
        {
            category: [{ required: true, message: i18n.global.t('shelf.components.shelf_title_details_form.rules.category.required') }],
            type: [{ required: true, message: i18n.global.t('shelf.components.shelf_title_details_form.rules.type.required') }],
            name: [
                { required: true, message: i18n.global.t('shelf.components.shelf_title_details_form.rules.name.required'), trigger: 'change' },
                { max: 255, message: i18n.global.t('shelf.components.shelf_title_details_form.rules.name.max', { max: 255 }), trigger: 'change' },
            ],
            original_name: [{ max: 255, message: i18n.global.t('shelf.components.shelf_title_details_form.rules.original_name.max', { max: 255 }), trigger: 'change' }],
            release_status: [{ required: true, message: i18n.global.t('shelf.components.shelf_title_details_form.rules.release_status.required') }],
            summary: [{ max: 10000, message: i18n.global.t('shelf.components.shelf_title_details_form.rules.summary.max', { max: 10000 }), trigger: 'change' }],
        },
        formFieldConfig.value,
    ),
);

const validate = async () => {
    await formRef.value.validate();
};

loading.value = true;
loadOptions().finally(() => {
    loading.value = false;
});

defineExpose({ validate });
</script>

<style lang="scss" scoped>
.shelf_form_hint {
    margin-top: 4px;
    font-size: 12px;
    color: #888;
}
</style>
