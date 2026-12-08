<template>
    <div v-if="checkPermission('shelf_value_map:list')" style="padding: 16px">
        <ShelfValueMapTable ref="tableRef" @edit="handleEdit" @options="(value) => (options = value)" />
        <!-- @standard-exception view.wiring: edits the clicked row as it is (provider, kind, source value); the backend has no get-by-id endpoint for a value map, so the URL cannot reopen it -->
        <EditShelfValueMapDialog
            v-if="checkPermission('shelf_value_map:edit')"
            v-model="dialogStates.edit.visible"
            :data="dialogStates.edit.data"
            :options="options"
            @success="handleRefreshTable"
            @close="clearRouteAction"
        />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { ref } from 'vue';
import { checkPermission, NoPermission, useDialogManager, useRouteActionHandler } from '@plugin-platform/core-ui';
import ShelfValueMapTable from '../components/Table/ShelfValueMapTable.vue';
import EditShelfValueMapDialog from '../components/ContainerDialog/EditShelfValueMapDialog.vue';

const { dialogStates, openEditDialog } = useDialogManager(['edit']);

// The edit dialog is wired by hand (see the template): no action of this page reopens from the URL.
const { clearRouteAction } = useRouteActionHandler({});

const tableRef = ref();
const options = ref({});

const handleEdit = (row) => openEditDialog(row);

const handleRefreshTable = () => {
    tableRef.value?.refresh?.();
    clearRouteAction();
};
</script>

<style lang="scss" scoped></style>
