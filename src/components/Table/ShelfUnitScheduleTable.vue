<template>
    <!-- Read-only release schedule of one season: each episode with its release date and my status. -->
    <div class="shelf_unit_schedule_table">
        <tiny-grid header-align="center" align="center" height="auto" max-height="420" auto-resize :resizable="true" :stripe="true" :border="true" :data="rows">
            <tiny-grid-column field="episode" :width="90" :title="$t('shelf.components.shelf_unit_schedule_table.column.episode')" />
            <tiny-grid-column field="name" :min-width="200" align="left" show-overflow :title="$t('shelf.components.shelf_unit_schedule_table.column.name')" />
            <tiny-grid-column field="release_at" :width="170" :title="$t('shelf.components.shelf_unit_schedule_table.column.release_at')" />
            <tiny-grid-column field="state" :width="130" :title="$t('shelf.components.shelf_unit_schedule_table.column.state')">
                <template #default="{ row }">
                    <ATag :color="STATE_COLORS[row.state]">{{ $t(`shelf.components.shelf_unit_schedule_table.state.${row.state}`) }}</ATag>
                </template>
            </tiny-grid-column>
        </tiny-grid>
    </div>
</template>

<script setup>
import { computed } from 'vue';
import { Grid as TinyGrid, GridColumn as TinyGridColumn } from '@opentiny/vue';
import { Tag as ATag } from 'ant-design-vue';
import { getI18nInstance } from '@plugin-platform/core-ui';

const props = defineProps({
    units: { type: Array, default: () => [] },
    // unit_id => { is_completed, ... } of the current watch record.
    logs: { type: Object, default: () => ({}) },
});

const i18n = getI18nInstance();

// Same colours as the episode grid.
const STATE_COLORS = { watched: 'green', out: 'blue', upcoming: 'default', special: 'gold' };

// A date without a time of day (midnight) shows the date only.
const formatRelease = (value) => {
    if (!value) return i18n.global.t('shelf.components.shelf_unit_schedule_table.no_date');
    const date = new Date(value);
    if (date.getHours() === 0 && date.getMinutes() === 0) return i18n.global.d(date, 'short');

    return i18n.global.d(date, 'long');
};

const rows = computed(() =>
    props.units.map((unit) => ({
        id: unit.id,
        episode: unit.label || (unit.unit_no ? `EP${unit.unit_no}` : '·'),
        name: unit.name ?? '',
        release_at: formatRelease(unit.release_at),
        state: props.logs?.[unit.id]?.is_completed === true ? 'watched' : !unit.released ? 'upcoming' : unit.counts_toward_progress === false ? 'special' : 'out',
    })),
);
</script>

<style lang="scss" scoped>
.shelf_unit_schedule_table {
    margin-top: 4px;
}
</style>
