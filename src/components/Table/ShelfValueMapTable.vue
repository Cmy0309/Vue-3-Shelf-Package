<template>
    <Table ref="tableRef" actionsSlotName="shelf_value_map_table.actions" :baseActions="baseActions" :column-config="columnConfig" :initList="fetchData" @cell-dblclick="handleDoubleClick">
        <template #toolbar>
            <ToolBar :id="tableName" :tableRef="tableRef" :filtersNum="filtersCount" :sortsNum="sortsCount" @filter="openDrawer" />
        </template>
        <template #default>
            <TableColumn field="provider" :title="$t('shelf.components.shelf_value_map_table.column.provider')" :width="110" />
            <TableColumn field="kind" :title="$t('shelf.components.shelf_value_map_table.column.kind')" :width="110">
                <template #default="{ row }">{{ getLabelFromValue(row.kind, options.kind ?? []) || row.kind }}</template>
            </TableColumn>
            <TableColumn field="external_value" :title="$t('shelf.components.shelf_value_map_table.column.external_value')" :width="180" />
            <TableColumn field="external_label" :title="$t('shelf.components.shelf_value_map_table.column.external_label')" :width="180" />
            <TableColumn field="dictionary_value" :title="$t('shelf.components.shelf_value_map_table.column.dictionary_value')" :width="160">
                <template #default="{ row }">{{ getLabelFromValue(row.dictionary_value, getOptionItems(options[row.kind])) || row.dictionary_value }}</template>
            </TableColumn>
            <TableColumn field="status" :title="$t('shelf.components.shelf_value_map_table.column.status')" :width="110">
                <template #default="{ row }">{{ getLabelFromValue(row.status, options.status ?? []) || row.status }}</template>
            </TableColumn>
            <TableColumn field="hit_count" :title="$t('shelf.components.shelf_value_map_table.column.hit_count')" :width="90" />
            <!-- Columns other plugins add to this table (slot shelf_value_map_table.columns). -->
            <component v-for="pluginColumn in pluginColumns" :key="pluginColumn.id" :is="pluginColumn.payload" />
            <TableColumn field="updated_at" :title="$t('shelf.components.shelf_value_map_table.column.updated_at')" :width="190">
                <template #default="{ row }">{{ row.updated_at ? $d(row.updated_at, 'long') : '' }}</template>
            </TableColumn>
        </template>
    </Table>
    <FilterSortDrawer
        v-model="isDrawerVisible"
        :initialFilters="filterTree"
        :initialSorts="sortList"
        :availableFilters="availableFilters"
        :availableSorts="availableSorts"
        @apply="applyConditions"
        @clear="clearConditions"
    />
    <!-- Dialogs of the row actions other plugins add to shelf_value_map_table.actions (slot shelf_value_map_table_modals). -->
    <component v-for="plugin in tableModalPlugins" :key="plugin.id" :is="plugin.payload" @success="refreshTable()" />
</template>

<script setup>
import { computed, ref } from 'vue';
import { IconEditor } from '@opentiny/vue-icon';
import {
    checkPermission,
    FilterSortDrawer,
    getI18nInstance,
    getLabelFromValue,
    getOptionItems,
    StatusCodes,
    Table,
    TableColumn,
    ToolBar,
    useConfigStore,
    useFilterSort,
    useMessage,
    useTableData,
} from '@plugin-platform/core-ui';
import { getShelfValueMapList, getShelfValueMapListMetadata } from '../../api';

const tableName = 'shelf_value_map_table';

const emit = defineEmits(['edit', 'options']);

const i18n = getI18nInstance();
const message = useMessage();
const configStore = useConfigStore();

const tableRef = ref(null);
const availableFilters = ref([]);
const availableSorts = ref([]);
const columnConfig = ref({});
const options = ref({});

const filterSort = useFilterSort({ name: tableName });
const { searchParams, filtersCount, sortsCount, openDrawer, isDrawerVisible, applyConditions, clearConditions, filterTree, sortList } = filterSort;

const { fetchData, refreshTable } = useTableData(tableRef, getShelfValueMapList, {
    searchParams,
    onSuccess: (data) => data.value_maps,
});

filterSort.onApply = () => refreshTable(true);

// Extension points of this table: shelf_value_map_table.actions (actionsSlotName), shelf_value_map_table.columns and shelf_value_map_table_modals.
const pluginColumns = computed(() => configStore.getSlot('shelf_value_map_table.columns'));

const tableModalPlugins = computed(() => configStore.getSlot('shelf_value_map_table_modals'));

const canRowAction = (row, action, ability) => checkPermission(`shelf_value_map:${action}`) && row?.abilities?.[ability] === true;

const baseActions = ref([
    {
        code: 'edit',
        label: i18n.global.t('shelf.components.shelf_value_map_table.menu.edit'),
        if: () => checkPermission('shelf_value_map:edit'),
        disabled: (row) => !row?.abilities?.can_edit,
        onClick: (row) => emit('edit', row),
        prefixIcon: IconEditor(),
        group: 1,
        icon: 'EditOutlined',
    },
]);

const initListMetaData = async () => {
    try {
        const result = await getShelfValueMapListMetadata();
        if (result.status === StatusCodes.SUCCESS) {
            availableFilters.value = result.data?.filters ?? [];
            availableSorts.value = result.data?.sorts ?? [];
            columnConfig.value = result.data?.data_access ?? {};
            options.value = result.data?.options ?? {};
            emit('options', options.value);
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.shelf_value_map_table.metadata_load_failed'));
    }
};

const handleDoubleClick = ({ row }) => {
    if (canRowAction(row, 'edit', 'can_edit')) {
        emit('edit', row);
    }
};

initListMetaData();

defineExpose({ refresh: refreshTable });
</script>

<style lang="scss" scoped></style>
