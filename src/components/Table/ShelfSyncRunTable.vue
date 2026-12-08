<template>
    <Table ref="tableRef" actionsSlotName="shelf_sync_run_table.actions" :baseActions="baseActions" :column-config="columnConfig" :initList="fetchData">
        <template #toolbar>
            <ToolBar :id="tableName" :tableRef="tableRef" :filtersNum="filtersCount" :sortsNum="sortsCount" @filter="openDrawer" />
        </template>
        <template #default>
            <TableColumn field="started_at" :title="$t('shelf.components.shelf_sync_run_table.column.started_at')" :width="190">
                <template #default="{ row }">{{ row.started_at ? $d(row.started_at, 'long') : '' }}</template>
            </TableColumn>
            <TableColumn field="trigger" :title="$t('shelf.components.shelf_sync_run_table.column.trigger')" :width="110" />
            <TableColumn field="status" :title="$t('shelf.components.shelf_sync_run_table.column.status')" :width="110">
                <template #default="{ row }">{{ getLabelFromValue(row.status, statusOptions) || row.status }}</template>
            </TableColumn>
            <TableColumn field="title_count" :title="$t('shelf.components.shelf_sync_run_table.column.title_count')" :width="90" />
            <TableColumn field="changed_count" :title="$t('shelf.components.shelf_sync_run_table.column.changed_count')" :width="90" />
            <TableColumn field="failed_count" :title="$t('shelf.components.shelf_sync_run_table.column.failed_count')" :width="90" />
            <TableColumn field="message" :title="$t('shelf.components.shelf_sync_run_table.column.message')" :min-width="240" show-overflow="tooltip" />
            <!-- Columns other plugins add to this table (slot shelf_sync_run_table.columns). -->
            <component v-for="pluginColumn in pluginColumns" :key="pluginColumn.id" :is="pluginColumn.payload" />
            <TableColumn field="finished_at" :title="$t('shelf.components.shelf_sync_run_table.column.finished_at')" :width="190">
                <template #default="{ row }">{{ row.finished_at ? $d(row.finished_at, 'long') : '' }}</template>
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
    <!-- Dialogs of the row actions other plugins add to shelf_sync_run_table.actions (slot shelf_sync_run_table_modals). -->
    <component v-for="plugin in tableModalPlugins" :key="plugin.id" :is="plugin.payload" @success="refreshTable()" />
</template>

<script setup>
import { computed, ref } from 'vue';
import { FilterSortDrawer, getI18nInstance, getLabelFromValue, StatusCodes, Table, TableColumn, ToolBar, useConfigStore, useFilterSort, useMessage, useTableData } from '@plugin-platform/core-ui';
import { getShelfSyncRunList, getShelfSyncRunListMetadata } from '../../api';

const tableName = 'shelf_sync_run_table';

const i18n = getI18nInstance();
const message = useMessage();
const configStore = useConfigStore();

const tableRef = ref(null);
const availableFilters = ref([]);
const availableSorts = ref([]);
const columnConfig = ref({});
const statusOptions = ref([]);
// Read-only history: no row actions.
const baseActions = ref([]);

const filterSort = useFilterSort({ name: tableName });
const { searchParams, filtersCount, sortsCount, openDrawer, isDrawerVisible, applyConditions, clearConditions, filterTree, sortList } = filterSort;

const { fetchData, refreshTable } = useTableData(tableRef, getShelfSyncRunList, {
    searchParams,
    onSuccess: (data) => data.sync_runs,
});

filterSort.onApply = () => refreshTable(true);

// Extension points of this table: shelf_sync_run_table.actions (actionsSlotName), shelf_sync_run_table.columns and shelf_sync_run_table_modals.
const pluginColumns = computed(() => configStore.getSlot('shelf_sync_run_table.columns'));

const tableModalPlugins = computed(() => configStore.getSlot('shelf_sync_run_table_modals'));

const initListMetaData = async () => {
    try {
        const result = await getShelfSyncRunListMetadata();
        if (result.status === StatusCodes.SUCCESS) {
            availableFilters.value = result.data?.filters ?? [];
            availableSorts.value = result.data?.sorts ?? [];
            columnConfig.value = result.data?.data_access ?? {};
            statusOptions.value = availableFilters.value.find((filter) => filter.value === 'status')?.options ?? [];
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.shelf_sync_run_table.metadata_load_failed'));
    }
};

initListMetaData();

defineExpose({ refresh: refreshTable });
</script>

<style lang="scss" scoped></style>
