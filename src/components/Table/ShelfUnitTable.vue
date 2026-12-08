<template>
    <!-- Editable episode list of one season (order = row order). Lengths are edited in minutes. -->
    <div class="shelf_unit_table_tools">
        <AButton size="small" @click="addRow">
            <PlusOutlined />
            {{ $t('shelf.components.shelf_unit_table.add') }}
        </AButton>
        <AButton size="small" :disabled="!selectedRows.length" danger @click="removeSelected">
            <DeleteOutlined />
            {{ $t('shelf.components.shelf_unit_table.remove', { count: selectedRows.length }) }}
        </AButton>
    </div>
    <div style="height: 420px">
        <tiny-grid
            ref="tableRef"
            header-align="center"
            align="center"
            height="auto"
            auto-resize
            :resizable="true"
            :stripe="true"
            :border="true"
            :data="tableData"
            :valid-config="{ highlightError: true }"
            :edit-config="{ trigger: 'click', mode: 'cell', showStatus: true }"
            :edit-rules="editRules"
            @select-change="handleSelect"
            @select-all="handleSelect"
        >
            <tiny-grid-column type="selection" :width="40" />
            <tiny-grid-column type="index" :width="50" :title="$t('shelf.components.shelf_unit_table.column.order')" />
            <tiny-grid-column field="unit_no" :width="80" :title="$t('shelf.components.shelf_unit_table.column.unit_no')" :editor="{ component: 'input', attrs: { type: 'number', min: 0 } }" />
            <tiny-grid-column field="label" :width="90" :title="$t('shelf.components.shelf_unit_table.column.label')" :editor="{ component: 'input' }" />
            <tiny-grid-column field="name" :min-width="160" :title="$t('shelf.components.shelf_unit_table.column.name')" :editor="{ component: 'input' }" />
            <tiny-grid-column
                field="variant"
                :width="110"
                :title="$t('shelf.components.shelf_unit_table.column.variant')"
                :editor="{ component: 'select', options: variantOptions }"
                :format-config="{ type: 'enum', data: variantOptions }"
            />
            <tiny-grid-column field="release_at" :width="190" :title="$t('shelf.components.shelf_unit_table.column.release_at')" :editor="{ component: 'input', attrs: { type: 'datetime-local' } }" />
            <tiny-grid-column field="length_minutes" :width="100" :title="$t('shelf.components.shelf_unit_table.column.length_minutes')" :editor="{ component: 'input', attrs: { type: 'number', min: 0 } }" />
        </tiny-grid>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Grid as TinyGrid, GridColumn as TinyGridColumn } from '@opentiny/vue';
import { Button as AButton } from 'ant-design-vue';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { getI18nInstance } from '@plugin-platform/core-ui';

const props = defineProps({
    variantOptions: { type: Array, default: () => [] },
});

const i18n = getI18nInstance();
const tableRef = ref();
const selectedRows = ref([]);
const tableData = defineModel({ type: Array, default: () => [] });

const variantOptions = computed(() => props.variantOptions.map((option) => ({ label: option.label, value: option.value })));

const addRow = () => {
    const last = tableData.value[tableData.value.length - 1];
    const next = Number(last?.unit_no ?? tableData.value.length) + 1;
    tableData.value = [...tableData.value, { id: null, unit_no: next, label: '', name: '', variant: 'regular', release_at: '', length_minutes: last?.length_minutes ?? null }];
};

const handleSelect = ({ selection }) => {
    selectedRows.value = selection ?? [];
};

const removeSelected = () => {
    tableData.value = tableData.value.filter((row) => !selectedRows.value.includes(row));
    selectedRows.value = [];
};

const editRules = ref({
    unit_no: [{ validator: (_row, value) => (value === '' || value === null || Number(value) >= 0 ? Promise.resolve() : Promise.reject(new Error(i18n.global.t('shelf.components.shelf_unit_table.rules.unit_no')))) }],
    name: [{ max: 255, message: i18n.global.t('shelf.components.shelf_unit_table.rules.name_max', { max: 255 }) }],
});

const validate = async () => {
    await tableRef.value.fullValidate();
};

defineExpose({ validate });
</script>

<style lang="scss" scoped>
.shelf_unit_table_tools {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;
}
</style>
