<template>
    <div v-if="checkPermission('shelf_sync_run:list')" style="padding: 16px">
        <ShelfSyncRunTable />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { checkPermission, NoPermission } from '@plugin-platform/core-ui';
import ShelfSyncRunTable from '../components/Table/ShelfSyncRunTable.vue';
</script>

<style lang="scss" scoped></style>
