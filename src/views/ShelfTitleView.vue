<template>
    <div v-if="checkPermission('shelf_title:list')" style="padding: 16px">
        <ShelfTitleTable ref="tableRef" @create="handleCreate" @view="handleView" @edit="handleEdit" @merge="handleMerge" />
        <CreateShelfTitleDialog v-if="checkPermission('shelf_title:create')" v-model="dialogStates.create.visible" @success="handleRefreshTable" @close="clearRouteAction" />
        <EditShelfTitleDialog v-if="checkPermission('shelf_title:edit')" v-model="dialogStates.edit.visible" :data="dialogStates.edit.data" @success="handleRefreshTable" @close="clearRouteAction" />
        <MergeShelfTitlesDialog v-if="checkPermission('shelf_title:merge')" v-model="dialogStates.merge.visible" :data="dialogStates.merge.data" @success="handleRefreshTable" @close="clearRouteAction" />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { ref } from 'vue';
import { checkPermission, getRouterInstance, NoPermission, useDialogManager, useRouteActionHandler } from '@plugin-platform/core-ui';
import ShelfTitleTable from '../components/Table/ShelfTitleTable.vue';
import CreateShelfTitleDialog from '../components/ContainerDialog/CreateShelfTitleDialog.vue';
import EditShelfTitleDialog from '../components/ContainerDialog/EditShelfTitleDialog.vue';
import MergeShelfTitlesDialog from '../components/ContainerDialog/MergeShelfTitlesDialog.vue';

const router = getRouterInstance();

const { dialogStates, openCreateDialog, openEditDialog, openMergeDialog } = useDialogManager(['create', 'edit', 'merge']);

const { clearRouteAction, setRouteAction } = useRouteActionHandler({
    create: { permission: 'shelf_title:create', handler: openCreateDialog },
    edit: { permission: 'shelf_title:edit', handler: ({ id }) => openEditDialog({ id }) },
    merge: { permission: 'shelf_title:merge', handler: ({ id }) => openMergeDialog({ id }) },
});

const tableRef = ref();

const handleCreate = () => {
    openCreateDialog();
    setRouteAction('create');
};

const handleView = (row) => router.push({ path: `/shelf_title_detail/${row.id}` });

const handleEdit = (row) => {
    openEditDialog(row);
    setRouteAction('edit', row.id);
};

const handleMerge = (row) => {
    openMergeDialog(row);
    setRouteAction('merge', row.id);
};

const handleRefreshTable = () => {
    tableRef.value?.refresh?.();
    clearRouteAction();
};
</script>

<style lang="scss" scoped></style>
