<template>
    <Table ref="tableRef" actionsSlotName="shelf_release_report_table.actions" :baseActions="baseActions" :column-config="columnConfig" :initList="fetchData" @cell-dblclick="handleDoubleClick">
        <template #toolbar>
            <ToolBar :id="tableName" :tableRef="tableRef" :filtersNum="filtersCount" :sortsNum="sortsCount" @filter="openDrawer" />
        </template>
        <template #default>
            <TableColumn field="title_name" :title="$t('shelf.components.shelf_release_report_table.column.title')" :width="240" />
            <TableColumn field="season_no" :title="$t('shelf.components.shelf_release_report_table.column.season_no')" :width="90" />
            <TableColumn field="released_up_to" :title="$t('shelf.components.shelf_release_report_table.column.released_up_to')" :width="130">
                <template #default="{ row }">{{ row.released_up_to ?? 0 }} / {{ row.unit_count ?? '?' }}</template>
            </TableColumn>
            <TableColumn field="reported_up_to" :title="$t('shelf.components.shelf_release_report_table.column.reported_up_to')" :width="130" />
            <TableColumn field="status" :title="$t('shelf.components.shelf_release_report_table.column.status')" :width="110">
                <template #default="{ row }">{{ getLabelFromValue(row.status, statusOptions) || row.status }}</template>
            </TableColumn>
            <TableColumn field="created_at" :title="$t('shelf.components.shelf_release_report_table.column.created_at')" :width="190">
                <template #default="{ row }">{{ row.created_at ? $d(row.created_at, 'long') : '' }}</template>
            </TableColumn>
            <TableColumn field="handled_at" :title="$t('shelf.components.shelf_release_report_table.column.handled_at')" :width="190">
                <template #default="{ row }">{{ row.handled_at ? $d(row.handled_at, 'long') : '' }}</template>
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
</template>

<script setup>
import { ref } from 'vue';
import { IconClose, IconEyeopen, IconYes } from '@opentiny/vue-icon';
import {
    checkPermission,
    FilterSortDrawer,
    getI18nInstance,
    getLabelFromValue,
    StatusCodes,
    Table,
    TableColumn,
    ToolBar,
    useConfirmDialog,
    useFilterSort,
    useLoading,
    useMessage,
    useTableData,
} from '@plugin-platform/core-ui';
import { getShelfReleaseReportList, getShelfReleaseReportListMetadata, handleShelfReleaseReport } from '../../api';

const tableName = 'shelf_release_report_table';

const emit = defineEmits(['view']);

const i18n = getI18nInstance();
const confirm = useConfirmDialog();
const loading = useLoading();
const message = useMessage();

const tableRef = ref(null);
const availableFilters = ref([]);
const availableSorts = ref([]);
const columnConfig = ref({});
const statusOptions = ref([]);

const filterSort = useFilterSort({ name: tableName });
const { searchParams, filtersCount, sortsCount, openDrawer, isDrawerVisible, applyConditions, clearConditions, filterTree, sortList } = filterSort;

const { fetchData, refreshTable } = useTableData(tableRef, getShelfReleaseReportList, {
    searchParams,
    onSuccess: (data) => data.reports,
});

filterSort.onApply = () => refreshTable(true);

const isPending = (row) => row?.status === 'pending';

const baseActions = ref([
    {
        code: 'view',
        label: i18n.global.t('shelf.components.shelf_release_report_table.menu.view'),
        if: () => checkPermission('shelf_title:view'),
        onClick: (row) => emit('view', row),
        prefixIcon: IconEyeopen(),
        group: 1,
        icon: 'EyeOutlined',
    },
    {
        code: 'accept',
        label: i18n.global.t('shelf.components.shelf_release_report_table.menu.accept'),
        if: () => checkPermission('shelf_release_report:handle'),
        disabled: (row) => !isPending(row),
        onClick: (row) => handleReport(row, 'accept'),
        prefixIcon: IconYes(),
        group: 1,
        icon: 'CheckOutlined',
    },
    {
        code: 'reject',
        label: i18n.global.t('shelf.components.shelf_release_report_table.menu.reject'),
        if: () => checkPermission('shelf_release_report:handle'),
        disabled: (row) => !isPending(row),
        onClick: (row) => handleReport(row, 'reject'),
        prefixIcon: IconClose(),
        group: 2,
        icon: 'CloseOutlined',
    },
]);

const initListMetaData = async () => {
    try {
        const result = await getShelfReleaseReportListMetadata();
        if (result.status === StatusCodes.SUCCESS) {
            availableFilters.value = result.data?.filters ?? [];
            availableSorts.value = result.data?.sorts ?? [];
            columnConfig.value = result.data?.data_access ?? {};
            statusOptions.value = availableFilters.value.find((filter) => filter.value === 'status')?.options ?? [];
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.shelf_release_report_table.metadata_load_failed'));
    }
};

const handleDoubleClick = ({ row }) => {
    if (checkPermission('shelf_title:view')) emit('view', row);
};

const handleReport = async (row, action) => {
    if (!(await confirm.confirm(i18n.global.t(`shelf.components.shelf_release_report_table.action.${action}.confirmation.title`), i18n.global.t(`shelf.components.shelf_release_report_table.action.${action}.confirmation.message`, { count: row.reported_up_to }), { width: 500 }))) {
        message.info(i18n.global.t(`shelf.components.shelf_release_report_table.action.${action}.confirmation.cancel`));

        return;
    }

    loading.show();
    try {
        const result = await handleShelfReleaseReport({ id: row.id, action });
        if (result.status === StatusCodes.SUCCESS) {
            message.success(result.message);
            refreshTable();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.shelf_release_report_table.action.failed'));
    } finally {
        loading.hide();
    }
};

initListMetaData();

defineExpose({ refresh: refreshTable });
</script>

<style lang="scss" scoped></style>
