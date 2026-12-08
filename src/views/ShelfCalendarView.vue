<template>
    <div v-if="checkPermission('shelf_record:list')" class="shelf_calendar">
        <div class="shelf_calendar_toolbar">
            <AButton :aria-label="$t('shelf.views.shelf_calendar_view.previous')" @click="move(-1)"><LeftOutlined /></AButton>
            <AButton @click="goToday">{{ $t('shelf.views.shelf_calendar_view.today') }}</AButton>
            <AButton :aria-label="$t('shelf.views.shelf_calendar_view.next')" @click="move(1)"><RightOutlined /></AButton>
            <strong class="shelf_calendar_range">{{ rangeText }}</strong>
            <ARadioGroup v-model:value="span" button-style="solid" @change="load">
                <ARadioButton value="week">{{ $t('shelf.views.shelf_calendar_view.week') }}</ARadioButton>
                <ARadioButton value="month">{{ $t('shelf.views.shelf_calendar_view.month') }}</ARadioButton>
            </ARadioGroup>
            <ARadioGroup v-model:value="scope" @change="load">
                <ARadio value="mine">{{ $t('shelf.views.shelf_calendar_view.mine') }}</ARadio>
                <ARadio value="all">{{ $t('shelf.views.shelf_calendar_view.all') }}</ARadio>
            </ARadioGroup>
        </div>

        <div v-loading="loading">
            <AEmpty v-if="!loading && !days.length" :description="$t('shelf.views.shelf_calendar_view.empty')" />
            <section v-for="day in days" :key="day.date" class="shelf_calendar_day" :class="{ shelf_calendar_today: day.date === todayKey }">
                <h4>{{ formatDay(day.date) }}</h4>
                <div class="shelf_calendar_items">
                    <button v-for="item in day.items" :key="item.unit_id" type="button" class="shelf_calendar_item" :aria-label="`${item.title_name} ${unitLabel(item)}`" @click="openTitle(item.title_id)">
                        <img v-if="item.poster_url" :src="item.poster_url" :alt="item.title_name" referrerpolicy="no-referrer" />
                        <div v-else class="shelf_calendar_placeholder">{{ (item.title_name ?? '?').slice(0, 2) }}</div>
                        <span class="shelf_calendar_item_text">
                            <strong>{{ item.title_name }}</strong>
                            <span>{{ unitLabel(item) }}</span>
                            <!-- @standard-exception format.date: the day is the column heading, so each item shows only its time of day -->
                            <span class="shelf_calendar_item_time">{{ formatTime(item.release_at) }}</span>
                            <ATag v-if="item.on_shelf" color="blue">{{ $t('shelf.views.shelf_calendar_view.on_shelf') }}</ATag>
                        </span>
                    </button>
                </div>
            </section>
        </div>
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Button as AButton, Empty as AEmpty, Radio as ARadio, RadioButton as ARadioButton, RadioGroup as ARadioGroup, Tag as ATag } from 'ant-design-vue';
import { LeftOutlined, RightOutlined } from '@ant-design/icons-vue';
import { checkPermission, getI18nInstance, getRouterInstance, NoPermission, StatusCodes, useMessage } from '@plugin-platform/core-ui';
import { getShelfCalendar } from '../api';

const i18n = getI18nInstance();
const router = getRouterInstance();
const message = useMessage();

const toKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const todayKey = toKey(new Date());
const anchor = ref(new Date());
const span = ref('week');
const scope = ref('mine');
const days = ref([]);
const loading = ref(false);

/** Week: Monday to Sunday around the anchor; month: the anchor's calendar month. */
const range = computed(() => {
    const base = new Date(anchor.value);
    if (span.value === 'month') {
        return { from: new Date(base.getFullYear(), base.getMonth(), 1), to: new Date(base.getFullYear(), base.getMonth() + 1, 0) };
    }
    const from = new Date(base);
    from.setDate(base.getDate() - ((base.getDay() + 6) % 7));
    const to = new Date(from);
    to.setDate(from.getDate() + 6);

    return { from, to };
});

const rangeText = computed(() => `${i18n.global.d(range.value.from, 'short')} – ${i18n.global.d(range.value.to, 'short')}`);

const unitLabel = (item) => [item.season_no && item.season_no > 1 ? `S${item.season_no}` : '', item.label || (item.unit_no ? `EP${item.unit_no}` : ''), item.name].filter(Boolean).join(' ');

const formatDay = (key) => {
    const [year, month, day] = key.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return `${date.toLocaleDateString(undefined, { weekday: 'long' })} · ${i18n.global.d(date, 'short')}`;
};

const formatTime = (value) => (value ? new Date(value).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '');

const load = async () => {
    loading.value = true;
    try {
        const result = await getShelfCalendar({ from: toKey(range.value.from), to: toKey(range.value.to), scope: scope.value });
        if (result.status === StatusCodes.SUCCESS) {
            days.value = result.data.days ?? [];
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_calendar_view.load_failed'));
    } finally {
        loading.value = false;
    }
};

const move = (step) => {
    const next = new Date(anchor.value);
    span.value === 'month' ? next.setMonth(next.getMonth() + step) : next.setDate(next.getDate() + step * 7);
    anchor.value = next;
    load();
};

const goToday = () => {
    anchor.value = new Date();
    load();
};

const openTitle = (titleId) => {
    if (titleId && checkPermission('shelf_title:view')) router.push({ path: `/shelf_title_detail/${titleId}` });
};

load();
</script>

<style lang="scss" scoped>
.shelf_calendar {
    padding: 16px;
    // The layout does not scroll the page; it scrolls itself (as the other report pages do).
    height: calc(100vh - 110px);
    overflow-y: auto;
    box-sizing: border-box;
}

.shelf_calendar_toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
}

.shelf_calendar_range {
    min-width: 200px;
}

.shelf_calendar_day {
    margin-bottom: 16px;
    padding: 10px 12px;
    border-radius: 8px;
    background: #fafafa;

    h4 {
        margin-bottom: 8px;
    }
}

.shelf_calendar_today {
    background: #e6f4ff;
}

.shelf_calendar_items {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 8px;
}

.shelf_calendar_item {
    display: flex;
    gap: 8px;
    padding: 6px;
    border: 1px solid #f0f0f0;
    border-radius: 8px;
    background: #fff;
    text-align: left;
    cursor: pointer;

    &:hover,
    &:focus-visible {
        border-color: #1677ff;
        outline: none;
    }

    img,
    .shelf_calendar_placeholder {
        flex: 0 0 48px;
        width: 48px;
        height: 72px;
        object-fit: cover;
        border-radius: 4px;
        background: #f0f0f0;
    }
}

.shelf_calendar_placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    color: #999;
}

.shelf_calendar_item_text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    font-size: 12px;

    strong {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
    }
}

.shelf_calendar_item_time {
    color: #888;
}
</style>
