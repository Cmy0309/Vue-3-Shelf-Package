<template>
    <div v-if="checkPermission('shelf_value_map:list')" style="padding: 16px">
        <ShelfValueMapTable ref="tableRef" @edit="openEditDialog" @options="(value) => (options = value)" />
        <EditShelfValueMapDialog v-if="checkPermission('shelf_value_map:edit')" v-model="dialogStates.edit.visible" :data="dialogStates.edit.data" :options="options" @success="handleRefreshTable" />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { ref } from 'vue';
import { checkPermission, NoPermission, useDialogManager } from '@plugin-platform/core-ui';
import ShelfValueMapTable from '../components/Table/ShelfValueMapTable.vue';
import EditShelfValueMapDialog from '../components/ContainerDialog/EditShelfValueMapDialog.vue';

const { dialogStates, openEditDialog } = useDialogManager(['edit']);

const tableRef = ref();
const options = ref({});

const handleRefreshTable = () => tableRef.value?.refresh?.();
</script>

<style lang="scss" scoped></style>
