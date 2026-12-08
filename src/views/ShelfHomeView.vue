<template>
    <div v-if="checkPermission('shelf_record:list')" class="shelf_home">
        <!-- Only the poster wall scrolls; the toolbar stays in place. -->
        <section class="shelf_home_section">
            <!-- Toolbar selects are nodes of the filter tree, so the filter & sort panel shows and edits them too. -->
            <div class="shelf_home_toolbar">
                <ASelect
                    v-for="select in toolbarSelects"
                    :key="select.key"
                    :value="select.value"
                    :options="select.options"
                    allow-clear
                    :placeholder="select.placeholder"
                    class="shelf_home_select"
                    @change="(value) => setSelect(select, value)"
                />
                <ACheckbox :checked="isFavoriteOnly" @change="(event) => setFavoriteOnly(event.target.checked)">{{ $t('shelf.views.shelf_home_view.favorite') }}</ACheckbox>
                <ToolbarSearch :filter-sort="filterSort" :fields="searchFields" />
                <ABadge :dot="filtersCount > 0 || sortsCount > 0" :offset="[-4, 4]">
                    <ToolButton icon="FilterOutlined" :tooltip="$t('core.components.tool_bar.buttons.filter')" @click="openDrawer" />
                </ABadge>
            </div>
            <div class="shelf_home_body">
                <PosterWall
                    :items="records"
                    :loading="recordsLoading"
                    :has-more="pageNumber < totalPageNumber"
                    :type-options="options.type"
                    :status-options="options.user_title_status"
                    :empty-text="$t('shelf.views.shelf_home_view.empty')"
                    :infinite="summary.infinite_scroll !== false"
                    @open="openTitle"
                    @load-more="loadMore"
                >
                    <template #extra="{ card }">
                        <div v-if="card.next_unit" class="shelf_home_next">{{ $t('shelf.views.shelf_home_view.next', { label: unitLabel(card.next_unit) }) }}</div>
                    </template>
                    <template v-if="checkPermission('shelf_record:edit')" #footer="{ card }">
                        <template v-if="!card.my?.is_completed">
                            <ATooltip :title="$t('shelf.views.shelf_home_view.tip_plus_one')">
                                <AButton size="small" type="primary" :aria-label="$t('shelf.views.shelf_home_view.plus_one')" @click="handlePlusOneClick(card)">+1</AButton>
                            </ATooltip>
                            <ATooltip :title="$t('shelf.views.shelf_home_view.tip_episodes')">
                                <AButton size="small" :aria-label="$t('shelf.views.shelf_home_view.episodes')" @click="handleEpisodes(card)"><UnorderedListOutlined /></AButton>
                            </ATooltip>
                            <ATooltip :title="$t('shelf.views.shelf_home_view.tip_watched')">
                                <AButton size="small" :aria-label="$t('shelf.views.shelf_home_view.mark_watched')" @click="handleMarkWatchedClick(card)"><CheckOutlined /></AButton>
                            </ATooltip>
                        </template>
                        <ATooltip v-else :title="$t('shelf.views.shelf_home_view.tip_episodes')">
                            <AButton size="small" :aria-label="$t('shelf.views.shelf_home_view.episodes')" @click="handleEpisodes(card)"><UnorderedListOutlined /></AButton>
                        </ATooltip>
                    </template>
                </PosterWall>
            </div>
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
        <!-- @standard-exception view.wiring: the episode picker of a poster card (shelf_record:edit), not a table action; it reloads the poster wall and the status counts, this page has no table -->
        <ShelfEpisodePickerDialog v-if="checkPermission('shelf_record:edit')" v-model="dialogStates.episodes.visible" :data="dialogStates.episodes.data" @success="refreshAll" @close="clearRouteAction" />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Badge as ABadge, Button as AButton, Checkbox as ACheckbox, InputSearch as AInputSearch, Select as ASelect, Tooltip as ATooltip } from 'ant-design-vue';
import { CheckOutlined, UnorderedListOutlined } from '@ant-design/icons-vue';
import {
    checkPermission,
    FilterSortDrawer,
    generateId,
    getI18nInstance,
    getOptionItems,
    getRouterInstance,
    NoPermission,
    StatusCodes,
    ToolbarSearch,
    ToolButton,
    toolbarSelectValue,
    useConfirmDialog,
    useDialogManager,
    useFilterSort,
    useLoading,
    useMessage,
    useRouteActionHandler,
} from '@plugin-platform/core-ui';
import PosterWall from '../components/Poster/PosterWall.vue';
import ShelfEpisodePickerDialog from '../components/ContainerDialog/ShelfEpisodePickerDialog.vue';
import { useShelfOptions } from '../composables';
import { getShelfHomeSummary, getShelfRecordList, getShelfRecordListMetadata, markShelfTitleWatched, plusOneShelfRun } from '../api';

const i18n = getI18nInstance();
const router = getRouterInstance();
const message = useMessage();
const loading = useLoading();
const confirm = useConfirmDialog();
const { options, loadOptions } = useShelfOptions();

const PAGE_SIZE = 30;

const summary = ref({ counts: {} });
const records = ref([]);
const recordsLoading = ref(false);
const pageNumber = ref(1);
const totalPageNumber = ref(1);

// The filter & sort panel; the toolbar selects are its status / type / country / release status conditions.
// Opens on the titles in progress; clearing the status select shows everything.
const filterSort = useFilterSort({
    name: 'shelf_home_record_list',
    onApply: () => reload(),
    defaultToolbarFilters: { status: { type: 'condition', field: 'status', operator: '$eq', value: 'in_progress' } },
    // Recently updated titles first.
    defaultSorts: [{ id: generateId(), field: 'updated_at', order: 'desc' }],
});
const { searchParams, filtersCount, sortsCount, openDrawer, isDrawerVisible, applyConditions, clearConditions, filterTree, sortList, toolbarFilters, setToolbarFilter } = filterSort;

const availableFilters = ref([]);
const availableSorts = ref([]);

// A dictionary filter carries its options as a group ({ key, options }); the selects take the plain array.
const filterOptions = (field, fallback) => {
    const options = availableFilters.value.find((item) => item.value === field)?.options;
    if (Array.isArray(options)) return options;

    return options ? getOptionItems(options) : (fallback ?? []);
};

// The search box searches the filters marked `search` (title name, original name).
const searchFields = computed(() => availableFilters.value.filter((item) => item.search));

// Favourites only: the is_favorite condition of the filter tree.
const isFavoriteOnly = computed(() => Boolean(toolbarFilters.value.favorite));
const setFavoriteOnly = (checked) => setToolbarFilter('favorite', checked ? { type: 'condition', field: 'is_favorite', operator: '$eq', value: 1 } : null);

const totalCount = computed(() => Object.values(summary.value.counts ?? {}).reduce((sum, count) => sum + Number(count), 0));

// Status options show how many titles each status holds.
const statusOptions = computed(() => filterOptions('status', options.value.user_title_status).map((status) => ({ ...status, label: `${status.label} (${summary.value.counts[status.value] ?? 0})` })));

const toolbarSelects = computed(() =>
    [
        { key: 'status', field: 'status', options: statusOptions.value, placeholder: i18n.global.t('shelf.views.shelf_home_view.all', { count: totalCount.value }) },
        { key: 'type', field: 'title.type', options: filterOptions('title.type', options.value.type), placeholder: i18n.global.t('shelf.views.shelf_home_view.type') },
        { key: 'country', field: 'title.country', options: filterOptions('title.country', options.value.country), placeholder: i18n.global.t('shelf.views.shelf_home_view.country') },
        { key: 'release_status', field: 'title.release_status', options: filterOptions('title.release_status', options.value.release_status), placeholder: i18n.global.t('shelf.views.shelf_home_view.release_status') },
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

const { dialogStates, openEpisodesDialog } = useDialogManager(['episodes']);

const { clearRouteAction, setRouteAction } = useRouteActionHandler({
    // @standard-exception view.wiring: reopens the episode picker of a title from the URL; the picker is wired by hand (see the template)
    episodes: { permission: 'shelf_record:edit', handler: ({ id }) => openEpisodesDialog({ id }) },
});

const handleEpisodes = (card) => {
    openEpisodesDialog({ id: card.id, name: card.name });
    setRouteAction('episodes', card.id);
};

const unitLabel = (unit) => [unit.season_no && unit.season_no > 1 ? `S${unit.season_no}` : '', unit.label || (unit.unit_no ? `EP${unit.unit_no}` : ''), unit.name].filter(Boolean).join(' ');

const loadSummary = async () => {
    try {
        const result = await getShelfHomeSummary();
        if (result.status === StatusCodes.SUCCESS) {
            summary.value = { counts: result.data.counts ?? {}, infinite_scroll: result.data.infinite_scroll };
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_home_view.load_failed'));
    }
};

const loadRecords = async (append = false) => {
    recordsLoading.value = true;
    try {
        const result = await getShelfRecordList({ ...searchParams.value, pageNumber: pageNumber.value, pageSize: PAGE_SIZE });
        if (result.status === StatusCodes.SUCCESS) {
            records.value = append ? [...records.value, ...(result.data.titles ?? [])] : (result.data.titles ?? []);
            totalPageNumber.value = result.data.totalPageNumber ?? 1;
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_home_view.load_failed'));
    } finally {
        recordsLoading.value = false;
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

const handlePlusOneClick = async (card) => {
    if (
        !(await confirm.confirm(i18n.global.t('shelf.views.shelf_home_view.plus_one_confirmation.title'), i18n.global.t('shelf.views.shelf_home_view.plus_one_confirmation.message', { name: card.name }), {
            width: 500,
        }))
    ) {
        message.info(i18n.global.t('shelf.views.shelf_home_view.plus_one_confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await plusOneShelfRun({ title_id: card.id });
        if (result.status === StatusCodes.SUCCESS) {
            message.success(i18n.global.t('shelf.views.shelf_home_view.plus_one_done', { name: card.name }));
            refreshAll();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_home_view.save_failed'));
    } finally {
        loading.hide();
    }
};

const handleMarkWatchedClick = async (card) => {
    if (
        !(await confirm.confirm(i18n.global.t('shelf.views.shelf_home_view.mark_watched_confirmation.title'), i18n.global.t('shelf.views.shelf_home_view.mark_watched_confirmation.message', { name: card.name }), {
            width: 500,
        }))
    ) {
        message.info(i18n.global.t('shelf.views.shelf_home_view.mark_watched_confirmation.cancel'));

        return;
    }
    loading.show();
    try {
        const result = await markShelfTitleWatched({ title_id: card.id });
        if (result.status === StatusCodes.SUCCESS) {
            message.success(result.message);
            refreshAll();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_home_view.save_failed'));
    } finally {
        loading.hide();
    }
};

loadOptions();
loadMetadata();
refreshAll();
</script>

<style lang="scss" scoped>
// The layout does not scroll the page: the toolbar stays, the poster wall scrolls under it.
.shelf_home {
    display: flex;
    flex-direction: column;
    padding: 16px 16px 0;
    height: calc(100vh - 110px);
    box-sizing: border-box;
}

.shelf_home_section {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
}

.shelf_home_body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 2px 2px 16px;
}

// Selects, favourites, search and the filter button stay on one line.
.shelf_home_toolbar {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
    // A narrow window scrolls the row sideways instead of wrapping it.
    overflow-x: auto;
    padding: 2px 2px 4px;
}

.shelf_home_select {
    flex: 0 1 140px;
    min-width: 110px;
}

.shelf_home_toolbar :deep(.toolbar_search) {
    flex: 0 1 220px;
    min-width: 140px;
}

.shelf_home_toolbar :deep(.ant-checkbox-wrapper) {
    white-space: nowrap;
}

.shelf_home_next {
    font-size: 12px;
    color: #1677ff;
}
</style>
