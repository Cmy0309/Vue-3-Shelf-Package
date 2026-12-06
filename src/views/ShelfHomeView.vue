<template>
    <div v-if="checkPermission('shelf_record:list')" class="shelf_home">
        <!-- Continue watching: the next episode of every title in progress, one click to mark it. -->
        <section v-if="summary.continue.length" class="shelf_home_section">
            <h3>{{ $t('shelf.views.home.continue') }}</h3>
            <PosterWall :items="summary.continue" :type-options="options.type_all" :status-options="options.user_title_status" :min-width="140" @open="openTitle">
                <template #extra="{ card }">
                    <div v-if="card.next_unit" class="shelf_home_next">{{ $t('shelf.views.home.next', { label: unitLabel(card.next_unit) }) }}</div>
                </template>
                <template v-if="checkPermission('shelf_record:edit')" #footer="{ card }">
                    <ATooltip :title="$t('shelf.views.home.tip_plus_one')">
                        <AButton size="small" type="primary" :aria-label="$t('shelf.views.home.plus_one')" @click="handlePlusOne(card)">+1</AButton>
                    </ATooltip>
                    <ATooltip :title="$t('shelf.views.home.tip_episodes')">
                        <AButton size="small" :aria-label="$t('shelf.views.home.episodes')" @click="openEpisodes(card)"><UnorderedListOutlined /></AButton>
                    </ATooltip>
                </template>
            </PosterWall>
        </section>

        <section v-if="summary.updates.length" class="shelf_home_section">
            <h3>{{ $t('shelf.views.home.updates') }}</h3>
            <div class="shelf_home_updates">
                <button v-for="item in summary.updates" :key="item.id" type="button" class="shelf_home_update" :aria-label="item.title?.name" @click="openTitle(item.title)">
                    <img v-if="item.title?.poster_url" :src="item.title.poster_url" :alt="item.title?.name" referrerpolicy="no-referrer" />
                    <span class="shelf_home_update_text">
                        <strong>{{ item.title?.name }}</strong>
                        <span>{{ unitLabel(item) }}</span>
                        <ATag :color="item.released ? 'green' : 'default'">{{ formatDate(item.release_at) }}</ATag>
                    </span>
                </button>
            </div>
        </section>

        <section class="shelf_home_section">
            <!-- Toolbar selects are nodes of the filter tree, so the filter & sort panel shows and edits them too. -->
            <div class="shelf_home_toolbar">
                <ASelect v-for="select in toolbarSelects" :key="select.key" :value="select.value" :options="select.options" allow-clear :placeholder="select.placeholder" class="shelf_home_select" @change="(value) => setSelect(select, value)" />
                <ACheckbox v-model:checked="filters.favorite" @change="reload">{{ $t('shelf.views.home.favorite') }}</ACheckbox>
                <AInputSearch v-model:value="filters.keyword" allow-clear :placeholder="$t('shelf.views.home.search')" style="width: 220px" @search="reload" />
                <ABadge :dot="filtersCount > 0 || sortsCount > 0" :offset="[-4, 4]">
                    <ToolButton icon="FilterOutlined" :tooltip="$t('core.components.tool_bar.buttons.filter')" @click="openDrawer" />
                </ABadge>
                <AButton v-if="checkPermission('shelf_discover:view')" type="primary" class="shelf_home_add" @click="goDiscover">{{ $t('shelf.views.home.add') }}</AButton>
            </div>
            <PosterWall :items="records" :loading="loading" :has-more="pageNumber < totalPageNumber" :type-options="options.type_all" :status-options="options.user_title_status" :empty-text="$t('shelf.views.home.empty')" @open="openTitle" @load-more="loadMore">
                <template v-if="checkPermission('shelf_record:edit')" #footer="{ card }">
                    <template v-if="card.my?.status !== 'completed'">
                        <ATooltip :title="$t('shelf.views.home.tip_plus_one')">
                            <AButton size="small" type="primary" :aria-label="$t('shelf.views.home.plus_one')" @click="handlePlusOne(card)">+1</AButton>
                        </ATooltip>
                        <ATooltip :title="$t('shelf.views.home.tip_episodes')">
                            <AButton size="small" :aria-label="$t('shelf.views.home.episodes')" @click="openEpisodes(card)"><UnorderedListOutlined /></AButton>
                        </ATooltip>
                        <ATooltip :title="$t('shelf.views.home.tip_watched')">
                            <AButton size="small" :aria-label="$t('shelf.views.home.mark_watched')" @click="handleMarkWatched(card)"><CheckOutlined /></AButton>
                        </ATooltip>
                    </template>
                    <ATooltip v-else :title="$t('shelf.views.home.tip_episodes')">
                        <AButton size="small" :aria-label="$t('shelf.views.home.episodes')" @click="openEpisodes(card)"><UnorderedListOutlined /></AButton>
                    </ATooltip>
                </template>
            </PosterWall>
        </section>

        <FilterSortDrawer
            v-model="isDrawerVisible"
            :initialFilters="filterTree"
            :initialSorts="sortList"
            :availableFilters="availableFilters"
            :availableSorts="availableSorts"
            @apply="applyConditions"
            @clear="clearConditions"
        />
        <ShelfEpisodePickerDialog v-if="checkPermission('shelf_record:edit')" v-model="episodeDialog.visible" :data="episodeDialog.data" @success="refreshAll" />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { Badge as ABadge, Button as AButton, Checkbox as ACheckbox, InputSearch as AInputSearch, Select as ASelect, Tag as ATag, Tooltip as ATooltip } from 'ant-design-vue';
import { CheckOutlined, UnorderedListOutlined } from '@ant-design/icons-vue';
import {
    checkPermission,
    FilterSortDrawer,
    getI18nInstance,
    getRouterInstance,
    NoPermission,
    StatusCodes,
    ToolButton,
    toolbarSelectValue,
    useConfirmDialog,
    useFilterSort,
    useLoading,
    useMessage,
} from '@plugin-platform/core-ui';
import PosterWall from '../components/Poster/PosterWall.vue';
import ShelfEpisodePickerDialog from '../components/ContainerDialog/ShelfEpisodePickerDialog.vue';
import { useShelfOptions } from '../composables/useShelfOptions';
import { getShelfHomeSummary, getShelfRecordList, getShelfRecordListMetadata, markShelfTitleWatched, plusOneShelfRun } from '../api';

const i18n = getI18nInstance();
const router = getRouterInstance();
const message = useMessage();
const pageLoading = useLoading();
const confirm = useConfirmDialog();
const { options, loadOptions } = useShelfOptions();

const PAGE_SIZE = 30;

const summary = ref({ counts: {}, continue: [], updates: [] });
const records = ref([]);
const loading = ref(false);
const pageNumber = ref(1);
const totalPageNumber = ref(1);
const filters = reactive({ keyword: '', favorite: false });

// The filter & sort panel; the toolbar selects are its status / type / country / release status conditions.
const filterSort = useFilterSort({ name: 'shelf_home_records', onApply: () => reload() });
const { searchParams, filtersCount, sortsCount, openDrawer, isDrawerVisible, applyConditions, clearConditions, filterTree, sortList, toolbarFilters, setToolbarFilter } = filterSort;

const availableFilters = ref([]);
const availableSorts = ref([]);

const filterOptions = (field, fallback) => availableFilters.value.find((item) => item.value === field)?.options ?? fallback ?? [];

const totalCount = computed(() => Object.values(summary.value.counts ?? {}).reduce((sum, count) => sum + Number(count), 0));

// Status options show how many titles each status holds.
const statusOptions = computed(() => (options.value.user_title_status ?? []).map((status) => ({ ...status, label: `${status.label} (${summary.value.counts[status.value] ?? 0})` })));

const toolbarSelects = computed(() =>
    [
        { key: 'status', field: 'status', options: statusOptions.value, placeholder: i18n.global.t('shelf.views.home.all', { count: totalCount.value }) },
        { key: 'type', field: 'title.type', options: filterOptions('title.type', options.value.type_all), placeholder: i18n.global.t('shelf.views.home.type') },
        { key: 'country', field: 'title.country', options: filterOptions('title.country', options.value.country), placeholder: i18n.global.t('shelf.views.home.country') },
        { key: 'release_status', field: 'title.release_status', options: filterOptions('title.release_status', options.value.release_status), placeholder: i18n.global.t('shelf.views.home.release_status') },
    ].map((select) => {
        // null: the panel changed the condition to one the select cannot show.
        const value = toolbarSelectValue(toolbarFilters.value[select.key], '$eq');

        return { ...select, value: value === '' || value === null ? undefined : value };
    }),
);

const setSelect = (select, value) => setToolbarFilter(select.key, value ? { type: 'condition', field: select.field, operator: '$eq', value } : null);

const loadMetadata = async () => {
    try {
        const result = await getShelfRecordListMetadata();
        if (result.status === StatusCodes.SUCCESS) {
            availableFilters.value = result.data.filters ?? [];
            availableSorts.value = result.data.sorts ?? [];
        }
    } catch {
        // The toolbar keeps the dictionary options; the panel stays empty.
    }
};

const episodeDialog = reactive({ visible: false, data: null });

const openEpisodes = (card) => Object.assign(episodeDialog, { visible: true, data: { id: card.id, name: card.name } });

const unitLabel = (unit) => [unit.season_no && unit.season_no > 1 ? `S${unit.season_no}` : '', unit.label || (unit.unit_no ? `EP${unit.unit_no}` : ''), unit.name].filter(Boolean).join(' ');

const formatDate = (value) => (value ? i18n.global.d(new Date(value), 'short') : '');

const loadSummary = async () => {
    try {
        const result = await getShelfHomeSummary();
        if (result.status === StatusCodes.SUCCESS) {
            summary.value = { counts: result.data.counts ?? {}, continue: result.data.continue ?? [], updates: result.data.updates ?? [] };
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.home.load_failed'));
    }
};

const loadRecords = async (append = false) => {
    loading.value = true;
    try {
        const result = await getShelfRecordList({ ...filters, ...searchParams.value, favorite: filters.favorite ? 1 : 0, pageNumber: pageNumber.value, pageSize: PAGE_SIZE });
        if (result.status === StatusCodes.SUCCESS) {
            records.value = append ? [...records.value, ...(result.data.titles ?? [])] : (result.data.titles ?? []);
            totalPageNumber.value = result.data.totalPageNumber ?? 1;
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.home.load_failed'));
    } finally {
        loading.value = false;
    }
};

const reload = () => {
    pageNumber.value = 1;
    loadRecords();
};

const loadMore = () => {
    pageNumber.value += 1;
    loadRecords(true);
};

const refreshAll = () => {
    loadSummary();
    reload();
};

const openTitle = (card) => {
    if (card?.id && checkPermission('shelf_title:view')) router.push({ path: `/shelf_title_detail/${card.id}` });
};

const goDiscover = () => router.push({ path: '/shelf_discover' });

const handlePlusOne = async (card) => {
    pageLoading.show();
    try {
        const result = await plusOneShelfRun({ title_id: card.id });
        if (result.status === StatusCodes.SUCCESS) {
            message.success(i18n.global.t('shelf.views.home.plus_one_done', { name: card.name }));
            refreshAll();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.home.save_failed'));
    } finally {
        pageLoading.hide();
    }
};

const handleMarkWatched = async (card) => {
    if (!(await confirm.confirm(i18n.global.t('shelf.views.home.mark_watched_confirmation.title'), i18n.global.t('shelf.views.home.mark_watched_confirmation.message', { name: card.name }), { width: 500 }))) {
        message.info(i18n.global.t('shelf.views.home.mark_watched_confirmation.cancel'));

        return;
    }
    pageLoading.show();
    try {
        const result = await markShelfTitleWatched({ title_id: card.id });
        if (result.status === StatusCodes.SUCCESS) {
            message.success(result.message);
            refreshAll();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.home.save_failed'));
    } finally {
        pageLoading.hide();
    }
};

loadOptions();
loadMetadata();
refreshAll();
</script>

<style lang="scss" scoped>
.shelf_home {
    padding: 16px;
    // The layout does not scroll the page; it scrolls itself (as the other report pages do).
    height: calc(100vh - 110px);
    overflow-y: auto;
    box-sizing: border-box;
}

.shelf_home_section {
    margin-bottom: 24px;

    h3 {
        margin-bottom: 10px;
    }
}

.shelf_home_toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
}

.shelf_home_select {
    width: 150px;
}

.shelf_home_add {
    margin-left: auto;
}

.shelf_home_next {
    font-size: 12px;
    color: #1677ff;
}

.shelf_home_updates {
    display: flex;
    gap: 10px;
    overflow-x: auto;
    padding-bottom: 6px;
}

.shelf_home_update {
    display: flex;
    flex: 0 0 240px;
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

    img {
        width: 48px;
        height: 72px;
        object-fit: cover;
        border-radius: 4px;
    }
}

.shelf_home_update_text {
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
</style>
