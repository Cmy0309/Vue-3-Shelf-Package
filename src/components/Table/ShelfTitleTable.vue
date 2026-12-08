<template>
    <Table ref="tableRef" actionsSlotName="shelf_title_table.actions" :baseActions="baseActions" :column-config="columnConfig" :initList="fetchData" @cell-dblclick="handleDoubleClick">
        <template #toolbar>
            <ToolBar :id="tableName" :tableRef="tableRef" :filtersNum="filtersCount" :sortsNum="sortsCount" @filter="openDrawer">
                <template #tools_left>
                    <ToolButton v-if="canCreate" icon="PlusOutlined" :tooltip="$t('shelf.components.shelf_title_table.toolbar.create')" @click="emit('create')" />
                </template>
            </ToolBar>
        </template>
        <template #default>
            <!-- A small poster first: titles are recognised by their picture. -->
            <TableColumn field="poster_url" :title="$t('shelf.components.shelf_title_table.column.poster')" :width="70">
                <template #default="{ row }">
                    <img v-if="row.poster_url" :src="row.poster_url" :alt="row.name" class="shelf_title_table_thumb" referrerpolicy="no-referrer" />
                </template>
            </TableColumn>
            <TableColumn field="name" :title="$t('shelf.components.shelf_title_table.column.name')" :width="260" />
            <TableColumn field="type" :title="$t('shelf.components.shelf_title_table.column.type')" :width="110">
                <template #default="{ row }">{{ getLabelFromValue(row.type, options.type_all ?? []) || row.type }}</template>
            </TableColumn>
            <TableColumn field="year" :title="$t('shelf.components.shelf_title_table.column.year')" :width="80" />
            <TableColumn field="country" :title="$t('shelf.components.shelf_title_table.column.country')" :width="110">
                <template #default="{ row }">{{ getLabelFromValue(row.country, options.country ?? []) || row.country }}</template>
            </TableColumn>
            <TableColumn field="release_status" :title="$t('shelf.components.shelf_title_table.column.release_status')" :width="120">
                <template #default="{ row }">{{ getLabelFromValue(row.release_status, options.release_status ?? []) }}</template>
            </TableColumn>
            <TableColumn field="released_units" :title="$t('shelf.components.shelf_title_table.column.released')" :width="100">
                <template #default="{ row }">{{ row.released_units }} / {{ row.total_units ?? '?' }}</template>
            </TableColumn>
            <TableColumn field="primary_provider" :title="$t('shelf.components.shelf_title_table.column.primary_provider')" :width="120" />
            <!-- Columns other plugins add to this table (slot shelf_title_table.columns). -->
            <component v-for="pluginColumn in pluginColumns" :key="pluginColumn.id" :is="pluginColumn.payload" />
            <TableColumn field="updated_at" :title="$t('shelf.components.shelf_title_table.column.updated_at')" :width="190">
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
    <!-- Dialogs of the row actions other plugins add to shelf_title_table.actions (slot shelf_title_table_modals). -->
    <component v-for="plugin in tableModalPlugins" :key="plugin.id" :is="plugin.payload" @success="refreshTable()" />
</template>

<script setup>
import { computed, ref } from 'vue';
import { IconDel, IconEditor, IconEyeopen } from '@opentiny/vue-icon';
import {
    checkPermission,
    FilterSortDrawer,
    getI18nInstance,
    getLabelFromValue,
    StatusCodes,
    Table,
    TableColumn,
    ToolBar,
    ToolButton,
    useConfigStore,
    useConfirmDialog,
    useFilterSort,
    useLoading,
    useMessage,
    useTableData,
} from '@plugin-platform/core-ui';
import { useShelfOptions } from '../../composables';
import { deleteShelfTitle, getShelfTitleList, getShelfTitleListMetadata } from '../../api';

const tableName = 'shelf_title_table';

const emit = defineEmits(['create', 'view', 'edit', 'merge']);

const i18n = getI18nInstance();
const confirm = useConfirmDialog();
const loading = useLoading();
const message = useMessage();
const configStore = useConfigStore();
const { options, loadOptions } = useShelfOptions();

const tableRef = ref(null);
const availableFilters = ref([]);
const availableSorts = ref([]);
const columnConfig = ref({});

const filterSort = useFilterSort({ name: tableName });
const { searchParams, filtersCount, sortsCount, openDrawer, isDrawerVisible, applyConditions, clearConditions, filterTree, sortList } = filterSort;

const { fetchData, refreshTable } = useTableData(tableRef, getShelfTitleList, {
    searchParams,
    onSuccess: (data) => data.titles,
});

filterSort.onApply = () => refreshTable(true);

// Extension points of this table: shelf_title_table.actions (actionsSlotName), shelf_title_table.columns and shelf_title_table_modals.
const pluginColumns = computed(() => configStore.getSlot('shelf_title_table.columns'));

const tableModalPlugins = computed(() => configStore.getSlot('shelf_title_table_modals'));

const canCreate = computed(() => checkPermission('shelf_title:create') && columnConfig.value?.abilities?.can_create === true);

const baseActions = ref([
    {
        code: 'view',
        label: i18n.global.t('shelf.components.shelf_title_table.menu.view'),
        if: () => checkPermission('shelf_title:view'),
        disabled: (row) => !row?.abilities?.can_view,
        onClick: (row) => emit('view', row),
        prefixIcon: IconEyeopen(),
        group: 1,
        icon: 'EyeOutlined',
    },
    {
        code: 'edit',
        label: i18n.global.t('shelf.components.shelf_title_table.menu.edit'),
        if: () => checkPermission('shelf_title:edit'),
        disabled: (row) => !row?.abilities?.can_edit,
        onClick: (row) => emit('edit', row),
        prefixIcon: IconEditor(),
        group: 1,
        icon: 'EditOutlined',
    },
    {
        code: 'merge',
        label: i18n.global.t('shelf.components.shelf_title_table.menu.merge'),
        if: () => checkPermission('shelf_title:merge'),
        disabled: (row) => !row?.abilities?.can_merge,
        onClick: (row) => emit('merge', row),
        prefixIcon: IconEditor(),
        group: 1,
        icon: 'MergeCellsOutlined',
    },
    {
        code: 'delete',
        label: i18n.global.t('shelf.components.shelf_title_table.menu.delete'),
        if: () => checkPermission('shelf_title:delete'),
        disabled: (row) => !row?.abilities?.can_delete,
        onClick: (row) => handleDeleteClick(row),
        prefixIcon: IconDel(),
        group: 2,
        icon: 'DeleteOutlined',
    },
]);

const initListMetaData = async () => {
    try {
        const result = await getShelfTitleListMetadata();
        if (result.status === StatusCodes.SUCCESS) {
            availableFilters.value = result.data?.filters ?? [];
            availableSorts.value = result.data?.sorts ?? [];
            columnConfig.value = result.data?.data_access ?? {};
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.shelf_title_table.metadata_load_failed'));
    }
};

const handleDoubleClick = ({ row }) => {
    if (checkPermission('shelf_title:view') && row?.abilities?.can_view) emit('view', row);
};

const handleDeleteClick = async (row) => {
    if (
        !(await confirm.confirm(i18n.global.t('shelf.components.shelf_title_table.action.delete.confirmation.title'), i18n.global.t('shelf.components.shelf_title_table.action.delete.confirmation.message'), {
            width: 500,
        }))
    ) {
        message.info(i18n.global.t('shelf.components.shelf_title_table.action.delete.confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await deleteShelfTitle({ id: row.id });
        if (result.status === StatusCodes.SUCCESS) {
            message.success(result.message);
            refreshTable();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.shelf_title_table.action.delete.failed'));
    } finally {
        loading.hide();
    }
};

loadOptions();
initListMetaData();

defineExpose({ refresh: refreshTable });
</script>

<style lang="scss" scoped>
.shelf_title_table_thumb {
    width: 36px;
    height: 54px;
    object-fit: cover;
    border-radius: 3px;
}
</style>
