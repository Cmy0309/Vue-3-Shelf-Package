<template>
    <!-- A month calendar of one season's episodes on their release days; colours as in the episode grid. -->
    <div class="shelf_unit_calendar">
        <tiny-calendar-view :key="startKey" :events="events" :year="start.year" :month="start.month" :modes="['month']" mode="month" />
        <div v-if="undated.length" class="shelf_unit_calendar_undated">
            {{ $t('shelf.components.shelf_unit_calendar.undated', { range: undatedRange, count: undated.length }) }}
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue';
import { CalendarView as TinyCalendarView } from '@opentiny/vue';

const props = defineProps({
    units: { type: Array, default: () => [] },
    // unit_id => { is_completed, ... } of the current watch record.
    logs: { type: Object, default: () => ({}) },
});

// Same meaning as the episode grid: watched, out, not out yet, special.
const THEMES = { watched: 'green', out: 'blue', upcoming: 'gray', special: 'yellow' };

const pad = (value) => String(value).padStart(2, '0');

// CalendarView reads 'YYYY-MM-DD HH:mm:ss' in local time.
const stamp = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;

const unitLabel = (unit) => unit.label || (unit.unit_no ? `EP${unit.unit_no}` : '·');

const state = (unit) => (props.logs?.[unit.id]?.is_completed === true ? 'watched' : !unit.released ? 'upcoming' : unit.counts_toward_progress === false ? 'special' : 'out');

const dated = computed(() => props.units.filter((unit) => unit.release_at));

const undated = computed(() => props.units.filter((unit) => !unit.release_at));

const undatedRange = computed(() => {
    const labels = undated.value.map(unitLabel);

    return labels.length > 1 ? `${labels[0]} – ${labels[labels.length - 1]}` : labels[0];
});

const events = computed(() =>
    dated.value.map((unit) => {
        const date = new Date(unit.release_at);

        return {
            id: unit.id,
            title: [unitLabel(unit), unit.name].filter(Boolean).join(' '),
            start: stamp(date),
            end: stamp(date),
            theme: THEMES[state(unit)],
        };
    }),
);

// Opens on the month of the next episode not out yet, else the last one out, else this month.
const start = computed(() => {
    const next = dated.value.find((unit) => !unit.released) ?? dated.value[dated.value.length - 1];
    const date = next ? new Date(next.release_at) : new Date();

    return { year: date.getFullYear(), month: date.getMonth() + 1 };
});

const startKey = computed(() => `${start.value.year}-${start.value.month}`);
</script>

<style lang="scss" scoped>
.shelf_unit_calendar {
    margin-top: 4px;
}

.shelf_unit_calendar_undated {
    margin-top: 8px;
    font-size: 12px;
    color: #888;
}
</style>
