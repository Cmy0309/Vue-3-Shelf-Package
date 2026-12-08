<template>
    <!-- Episodes of the titles on my shelf: today, the coming week, yesterday. -->
    <div v-if="checkPermission('shelf_record:list')" class="shelf_releases_widget">
        <ARadioGroup v-model:value="range" size="small" button-style="solid" class="shelf_releases_widget_range">
            <ARadioButton v-for="key in RANGES" :key="key" :value="key">{{ $t(`shelf.components.shelf_releases_widget.range.${key}`, { count: grouped[key].length }) }}</ARadioButton>
        </ARadioGroup>
        <div v-loading="loading" class="shelf_releases_widget_list">
            <AEmpty v-if="!loading && !grouped[range].length" :description="$t('shelf.components.shelf_releases_widget.empty')" />
            <button v-for="item in grouped[range]" :key="item.id" type="button" class="shelf_releases_widget_item" :aria-label="item.title?.name" @click="openTitle(item.title)">
                <img v-if="item.title?.poster_url" :src="item.title.poster_url" :alt="item.title?.name" referrerpolicy="no-referrer" />
                <span class="shelf_releases_widget_text">
                    <strong>{{ item.title?.name }}</strong>
                    <span>{{ unitLabel(item) }}</span>
                    <!-- @standard-exception format.date: a compact date-only tag inside a release group (today / yesterday / next 7 days); the time is not shown -->
                    <ATag :color="item.released ? 'green' : 'default'">{{ formatDate(item.release_at) }}</ATag>
                </span>
            </button>
        </div>
    </div>
    <DashboardWidgetNoPermission v-else />
</template>

<script setup>
import { computed, ref } from 'vue';
import { Empty as AEmpty, RadioButton as ARadioButton, RadioGroup as ARadioGroup, Tag as ATag } from 'ant-design-vue';
import { checkPermission, DashboardWidgetNoPermission, getI18nInstance, getRouterInstance, StatusCodes, useMessage } from '@plugin-platform/core-ui';
import { getShelfHomeSummary } from '../../api';

defineProps({
    widgetSettings: { type: Object, default: () => ({}) },
});

const RANGES = ['today', 'week', 'yesterday'];

const i18n = getI18nInstance();
const router = getRouterInstance();
const message = useMessage();

const loading = ref(false);
const updates = ref([]);
const range = ref('today');

const dayKey = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

// The summary holds yesterday to a week ahead; split by the local day of release.
const grouped = computed(() => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const weekEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
    const groups = { today: [], week: [], yesterday: [] };
    for (const item of updates.value) {
        if (!item.release_at) continue;
        const date = new Date(item.release_at);
        if (dayKey(date) === dayKey(today)) groups.today.push(item);
        if (dayKey(date) === dayKey(yesterday)) groups.yesterday.push(item);
        else if (date < weekEnd && date >= new Date(today.getFullYear(), today.getMonth(), today.getDate())) groups.week.push(item);
    }

    return groups;
});

const unitLabel = (unit) => [unit.season_no && unit.season_no > 1 ? `S${unit.season_no}` : '', unit.label || (unit.unit_no ? `EP${unit.unit_no}` : ''), unit.name].filter(Boolean).join(' ');

const formatDate = (value) => (value ? i18n.global.d(new Date(value), 'short') : '');

const openTitle = (title) => {
    if (title?.id && checkPermission('shelf_title:view')) router.push({ path: `/shelf_title_detail/${title.id}` });
};

const initData = async () => {
    if (!checkPermission('shelf_record:list')) return;
    loading.value = true;
    try {
        const result = await getShelfHomeSummary();
        if (result.status === StatusCodes.SUCCESS) {
            updates.value = result.data.updates ?? [];
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.shelf_releases_widget.load_failed'));
    } finally {
        loading.value = false;
    }
};

initData();
</script>

<style lang="scss" scoped>
.shelf_releases_widget {
    display: flex;
    flex-direction: column;
    gap: 8px;
    height: 100%;
    padding: 12px;
    box-sizing: border-box;
}

// A narrow widget wraps the range buttons instead of cutting them off.
.shelf_releases_widget_range {
    display: flex;
    flex-wrap: wrap;
    row-gap: 4px;
}

.shelf_releases_widget_list {
    flex: 1;
    min-height: 80px;
    overflow-y: auto;
}

.shelf_releases_widget_item {
    display: flex;
    gap: 8px;
    width: 100%;
    padding: 4px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    text-align: left;
    cursor: pointer;

    &:hover,
    &:focus-visible {
        background: rgb(0 0 0 / 4%);
        outline: none;
    }

    img {
        width: 36px;
        height: 54px;
        object-fit: cover;
        border-radius: 4px;
    }
}

.shelf_releases_widget_text {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
    font-size: 12px;

    strong {
        max-width: 100%;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
    }
}
</style>
