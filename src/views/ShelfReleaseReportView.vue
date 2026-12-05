<template>
    <div v-if="checkPermission('shelf_release_report:list')" style="padding: 16px">
        <ShelfReleaseReportTable ref="tableRef" @view="handleView" />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { ref } from 'vue';
import { checkPermission, getRouterInstance, NoPermission } from '@plugin-platform/core-ui';
import ShelfReleaseReportTable from '../components/Table/ShelfReleaseReportTable.vue';

const router = getRouterInstance();
const tableRef = ref();

const handleView = (row) => {
    if (row.title_id) router.push({ path: `/shelf_title_detail/${row.title_id}` });
};
</script>

<style lang="scss" scoped></style>
