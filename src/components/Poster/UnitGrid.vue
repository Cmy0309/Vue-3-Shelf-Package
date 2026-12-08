<template>
    <!--
        The episodes of one season as cells. Click toggles watched; the context menu (right click, or the menu key)
        marks everything up to a cell or saves a position inside it. Unreleased cells are dashed and not clickable.
    -->
    <div class="shelf_unit_grid">
        <ADropdown v-for="unit in units" :key="unit.id" :trigger="['contextmenu']" :disabled="!editable || !unit.released">
            <button
                type="button"
                class="shelf_unit_grid_cell"
                :class="cellClass(unit)"
                :disabled="!editable || !unit.released"
                :title="cellTitle(unit)"
                :aria-label="cellTitle(unit)"
                :aria-pressed="isDone(unit)"
                @click="emit('toggle', unit, !isDone(unit))"
            >
                {{ unit.label || unit.unit_no || '·' }}
                <span v-if="positionPercent(unit) !== null" class="shelf_unit_grid_position" :style="{ width: `${positionPercent(unit)}%` }" />
            </button>
            <template #overlay>
                <AMenu>
                    <AMenuItem key="up_to" @click="emit('mark-up-to', unit)">{{ $t('shelf.components.unit_grid.mark_up_to') }}</AMenuItem>
                    <AMenuItem key="position" @click="emit('position', unit)">{{ $t('shelf.components.unit_grid.save_position') }}</AMenuItem>
                </AMenu>
            </template>
        </ADropdown>
    </div>
    <!-- What the cell colours mean. -->
    <div v-if="legend" class="shelf_unit_grid_legend">
        <span v-for="item in LEGEND" :key="item">
            <i :class="`shelf_unit_grid_swatch shelf_unit_grid_swatch_${item}`" />
            {{ $t(`shelf.components.unit_grid.legend.${item}`) }}
        </span>
    </div>
</template>

<script setup>
import { Dropdown as ADropdown, Menu as AMenu, MenuItem as AMenuItem } from 'ant-design-vue';
import { getI18nInstance } from '@plugin-platform/core-ui';

const props = defineProps({
    units: { type: Array, default: () => [] },
    // unit_id => { is_completed, position_value, position_unit, length_value } of the current run.
    logs: { type: Object, default: () => ({}) },
    editable: { type: Boolean, default: false },
    legend: { type: Boolean, default: false },
});

const LEGEND = ['watched', 'out', 'upcoming', 'special', 'position'];

const emit = defineEmits(['toggle', 'mark-up-to', 'position']);

const i18n = getI18nInstance();

const isDone = (unit) => props.logs?.[unit.id]?.is_completed === true;

const positionPercent = (unit) => {
    const log = props.logs?.[unit.id];
    if (!log || log.is_completed || !log.position_value || !log.length_value) return null;

    return Math.min(100, Math.round((log.position_value / log.length_value) * 100));
};

const cellClass = (unit) => ({
    shelf_unit_grid_done: isDone(unit),
    shelf_unit_grid_unreleased: !unit.released,
    shelf_unit_grid_special: unit.counts_toward_progress === false,
});

const cellTitle = (unit) => {
    const parts = [unit.label || (unit.unit_no ? `EP${unit.unit_no}` : ''), unit.name].filter(Boolean);
    if (!unit.released) parts.push(unit.release_at ? i18n.global.t('shelf.components.unit_grid.release_on', { date: String(unit.release_at).slice(0, 10) }) : i18n.global.t('shelf.components.unit_grid.unreleased'));
    else if (isDone(unit)) parts.push(i18n.global.t('shelf.components.unit_grid.watched'));

    return parts.join(' · ');
};
</script>

<style lang="scss" scoped>
.shelf_unit_grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(46px, 1fr));
    gap: 6px;
}

.shelf_unit_grid_cell {
    position: relative;
    height: 34px;
    border: 1px solid #d9d9d9;
    border-radius: 6px;
    background: #fff;
    overflow: hidden;
    cursor: pointer;
    font-size: 12px;

    &:hover:not(:disabled),
    &:focus-visible {
        border-color: #1677ff;
        outline: none;
    }
}

.shelf_unit_grid_done {
    border-color: #52c41a;
    background: #52c41a;
    color: #fff;
}

.shelf_unit_grid_unreleased {
    border-style: dashed;
    color: #bbb;
    background: #fafafa;
    cursor: not-allowed;
}

.shelf_unit_grid_special:not(.shelf_unit_grid_done) {
    font-style: italic;
    background: #fffbe6;
}

.shelf_unit_grid_legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin-top: 10px;
    font-size: 12px;
    color: #666;

    span {
        display: inline-flex;
        align-items: center;
        gap: 6px;
    }
}

.shelf_unit_grid_swatch {
    position: relative;
    display: inline-block;
    width: 18px;
    height: 14px;
    border: 1px solid #d9d9d9;
    border-radius: 3px;
    background: #fff;
    overflow: hidden;
}

.shelf_unit_grid_swatch_watched {
    border-color: #52c41a;
    background: #52c41a;
}

.shelf_unit_grid_swatch_upcoming {
    border-style: dashed;
    background: #fafafa;
}

.shelf_unit_grid_swatch_special {
    background: #fffbe6;
}

.shelf_unit_grid_swatch_position::after {
    content: '';
    position: absolute;
    left: 0;
    bottom: 0;
    width: 60%;
    height: 3px;
    background: #1677ff;
}

.shelf_unit_grid_position {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 3px;
    background: #1677ff;
}
</style>
