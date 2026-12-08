<template>
    <div v-if="checkPermission('shelf_record:list')" class="shelf_discover">
        <div class="shelf_discover_toolbar">
            <AInputSearch v-model:value="keyword" allow-clear enter-button :placeholder="$t('shelf.views.shelf_discover_view.search')" style="max-width: 420px" @search="handleSearch" />
            <ACheckbox v-if="canImport" v-model:checked="selecting">{{ $t('shelf.views.shelf_discover_view.select') }}</ACheckbox>
            <template v-if="selecting && selected.length">
                <AButton @click="handleBatchClick('interested')">{{ $t('shelf.views.shelf_discover_view.batch_want', { count: selected.length }) }}</AButton>
                <AButton type="primary" @click="handleBatchClick('completed')">{{ $t('shelf.views.shelf_discover_view.batch_watched', { count: selected.length }) }}</AButton>
            </template>
        </div>

        <ATabs v-model:activeKey="tab" @change="handleTabChange">
            <ATabPane v-if="searching" key="search" :tab="$t('shelf.views.shelf_discover_view.tabs.search')" />
            <ATabPane v-for="item in TABS" :key="item" :tab="$t(`shelf.views.shelf_discover_view.tabs.${item}`)" />
        </ATabs>

        <div v-if="tab !== 'search' && tab !== 'library' && tab !== 'trending'" class="shelf_discover_filters">
            <AInputNumber v-if="tab === 'year' || tab === 'anime_season'" v-model:value="params.year" :min="1900" :max="2100" :placeholder="$t('shelf.views.shelf_discover_view.year')" @change="reload" />
            <ASelect v-if="tab === 'anime_season'" v-model:value="params.season" :options="seasonOptions" style="width: 120px" @change="reload" />
            <ASelect
                v-if="tab === 'year'"
                v-model:value="params.country"
                :options="options.country ?? []"
                allow-clear
                show-search
                option-filter-prop="label"
                style="width: 180px"
                :placeholder="$t('shelf.views.shelf_discover_view.country')"
                @change="reload"
            />
            <ASelect v-if="tab !== 'anime_season'" v-model:value="params.type" :options="options.type ?? []" allow-clear style="width: 140px" :placeholder="$t('shelf.views.shelf_discover_view.type')" @change="reload" />
        </div>

        <!-- Only the tab's content scrolls (and loads more); the search, tabs and filters stay in place. -->
        <div class="shelf_discover_body">
            <AAlert v-if="errors.length" type="warning" show-icon closable class="shelf_discover_alert" :message="$t('shelf.views.shelf_discover_view.provider_errors', { providers: errors.join(', ') })" />

            <template v-if="tab === 'search' && localItems.length">
                <h4>{{ $t('shelf.views.shelf_discover_view.in_library') }}</h4>
                <PosterWall :items="localItems" :type-options="options.type" :status-options="options.user_title_status" :min-width="130" compact @open="handleOpen" />
                <h4 class="shelf_discover_heading">{{ $t('shelf.views.shelf_discover_view.from_sources') }}</h4>
            </template>

            <PosterWall
                :items="items"
                :loading="listLoading"
                :has-more="hasMore"
                :infinite="infiniteScroll"
                :type-options="options.type"
                :status-options="options.user_title_status"
                @open="handleOpen"
                @load-more="loadMore"
            >
                <template v-if="selecting" #extra="{ card }">
                    <ACheckbox :checked="isSelected(card)" @click.stop @change="toggleSelected(card)">{{ $t('shelf.views.shelf_discover_view.choose') }}</ACheckbox>
                </template>
                <template v-if="canImport" #actions="{ card }">
                    <ATooltip v-if="!card.my" :title="$t('shelf.views.shelf_discover_view.tip_want')">
                        <AButton size="small" :aria-label="$t('shelf.views.shelf_discover_view.want')" @click="handleImport(card, 'interested')"><PlusOutlined /></AButton>
                    </ATooltip>
                    <ATooltip v-if="!card.my?.is_completed" :title="$t('shelf.views.shelf_discover_view.tip_watched')">
                        <AButton size="small" :aria-label="$t('shelf.views.shelf_discover_view.watched')" @click="handleImport(card, 'completed')"><CheckOutlined /></AButton>
                    </ATooltip>
                </template>
            </PosterWall>

            <ProviderAttribution :items="providers" />
        </div>

        <!-- @standard-exception view.wiring: opened by an import whose title name matches library titles; it carries the import's refs and candidates, which the URL cannot -->
        <ImportShelfTitleDialog v-if="checkPermission('shelf_title:import')" v-model="dialogStates.import.visible" :data="dialogStates.import.data" @success="handleImported" @close="clearRouteAction" />
        <!-- @standard-exception view.wiring: previews a provider card that is not in the library yet; its refs and the loaded preview cannot be carried by the URL -->
        <ShelfTitlePreviewDialog
            v-if="checkPermission('shelf_discover:view')"
            ref="previewDialogRef"
            v-model="previewDialog.visible"
            :preview="previewDialog.preview"
            :loading="previewDialog.loading"
            :options="options"
            @import="importPreview"
        />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import {
    Alert as AAlert,
    Button as AButton,
    Checkbox as ACheckbox,
    InputNumber as AInputNumber,
    InputSearch as AInputSearch,
    Select as ASelect,
    TabPane as ATabPane,
    Tabs as ATabs,
    Tooltip as ATooltip,
} from 'ant-design-vue';
import { CheckOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { checkPermission, getI18nInstance, getRouterInstance, NoPermission, StatusCodes, useConfirmDialog, useDialogManager, useLoading, useMessage, useRouteActionHandler } from '@plugin-platform/core-ui';
import PosterWall from '../components/Poster/PosterWall.vue';
import ProviderAttribution from '../components/Poster/ProviderAttribution.vue';
import ImportShelfTitleDialog from '../components/ContainerDialog/ImportShelfTitleDialog.vue';
import ShelfTitlePreviewDialog from '../components/ContainerDialog/ShelfTitlePreviewDialog.vue';
import { useShelfImport, useShelfTitlePreview, useShelfOptions } from '../composables';
import { batchMarkShelfTitles, getShelfDiscoverList, getShelfProviderList, searchShelfProviders } from '../api';

// By Year also filters by origin country.
const TABS = ['trending', 'anime_season', 'year', 'library'];

const i18n = getI18nInstance();
const router = getRouterInstance();
const message = useMessage();
const loading = useLoading();
const confirm = useConfirmDialog();
const { options, loadOptions } = useShelfOptions();

const now = new Date();
const currentSeason = ['winter', 'winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'fall', 'fall', 'fall'][now.getMonth()];

const tab = ref('trending');
const keyword = ref('');
const searching = ref(false);
const items = ref([]);
const localItems = ref([]);
const errors = ref([]);
const providers = ref([]);
// Setting shelf_infinite_scroll, sent with each discover page.
const infiniteScroll = ref(true);
const listLoading = ref(false);
const page = ref(1);
const hasMore = ref(false);
const params = reactive({ year: now.getFullYear(), season: currentSeason, country: null, type: null });
const selecting = ref(false);
const selected = ref([]);

const canImport = computed(() => checkPermission('shelf_title:import'));

const { dialogStates, openImportDialog } = useDialogManager(['import']);

// Both dialogs are wired by hand (see the template): no action of this page reopens from the URL.
const { clearRouteAction } = useRouteActionHandler({});

const seasonOptions = computed(() => ['winter', 'spring', 'summer', 'fall'].map((value) => ({ value, label: i18n.global.t(`shelf.views.shelf_discover_view.seasons.${value}`) })));

// Tabs and searches can overlap on a slow backend: only the latest request may write the list.
let requestNo = 0;

const load = async (append = false) => {
    const current = ++requestNo;
    listLoading.value = true;
    if (!append) items.value = [];
    try {
        const result =
            tab.value === 'search'
                ? await searchShelfProviders({ keyword: keyword.value, page: page.value })
                : await getShelfDiscoverList({ tab: tab.value, page: page.value, ...Object.fromEntries(Object.entries(params).filter(([, value]) => value !== null && value !== '')) });
        if (current !== requestNo) return;
        if (result.status === StatusCodes.SUCCESS) {
            const data = result.data ?? {};
            items.value = append ? [...items.value, ...(data.items ?? [])] : (data.items ?? []);
            if (tab.value === 'search' && !append) localItems.value = data.local ?? [];
            errors.value = data.errors ?? [];
            if (data.infinite_scroll !== undefined) infiniteScroll.value = data.infinite_scroll !== false;
            hasMore.value = tab.value === 'search' ? (data.items ?? []).length > 0 : Boolean(data.has_more);
        } else {
            message.error(result.message);
        }
    } catch (error) {
        if (current === requestNo) message.error(error?.message || i18n.global.t('shelf.views.shelf_discover_view.load_failed'));
    } finally {
        if (current === requestNo) listLoading.value = false;
    }
};

const reload = () => {
    page.value = 1;
    selected.value = [];
    load();
};

const loadMore = () => {
    page.value += 1;
    load(true);
};

const handleTabChange = () => {
    if (tab.value !== 'search') {
        searching.value = false;
        localItems.value = [];
    }
    reload();
};

const handleSearch = () => {
    if (!keyword.value?.trim()) return;
    searching.value = true;
    tab.value = 'search';
    reload();
};

const openTitle = (titleId) => {
    if (titleId && checkPermission('shelf_title:view')) router.push({ path: `/shelf_title_detail/${titleId}` });
};

// Key of the provider card whose import is waiting for the decision dialog.
const pendingKey = ref(null);

/** Replaces the provider card by the library card, so its shelf status shows at once. */
const applyImported = (data, key) => {
    const card = data?.card;
    if (!card) return;
    items.value = items.value.map((item) => (item.key === key ? { ...item, ...card, key, title_id: card.id, in_library: true } : item));
};

const { importCard } = useShelfImport({
    onImported: (data, card) => applyImported(data, card.key),
    onDecision: (data) => {
        openImportDialog(data);
    },
});

const handleImported = (data) => applyImported(data, pendingKey.value);

const handleImport = (card, status) => {
    pendingKey.value = card.key;
    importCard(card, status);
};

const { previewDialogRef, previewDialog, openPreview, importPreview } = useShelfTitlePreview({
    openTitle,
    importCard: (card, status) => {
        pendingKey.value = card.key;

        return importCard(card, status);
    },
});

/** Opening a card: library titles open their page; a provider card opens a preview of the provider's data. */
const handleOpen = (card) => {
    if (card.title_id || (card.in_library !== false && card.id && !card.refs)) {
        openTitle(card.title_id ?? card.id);

        return;
    }
    openPreview(card);
};

const isSelected = (card) => selected.value.some((item) => item.key === card.key);

const toggleSelected = (card) => {
    selected.value = isSelected(card) ? selected.value.filter((item) => item.key !== card.key) : [...selected.value, card];
};

const handleBatchClick = async (status) => {
    if (
        !(await confirm.confirm(i18n.global.t('shelf.views.shelf_discover_view.batch_confirmation.title'), i18n.global.t('shelf.views.shelf_discover_view.batch_confirmation.message', { count: selected.value.length }), {
            width: 500,
        }))
    ) {
        message.info(i18n.global.t('shelf.views.shelf_discover_view.batch_confirmation.cancel'));

        return;
    }

    loading.show();
    try {
        const result = await batchMarkShelfTitles({
            status,
            items: selected.value.map((card) => (card.title_id ? { title_id: card.title_id } : { refs: (card.refs ?? []).slice(0, 10) })),
        });
        if (result.status === StatusCodes.SUCCESS) {
            const failed = result.data.failed?.length ?? 0;
            failed ? message.warning(i18n.global.t('shelf.views.shelf_discover_view.batch_partial', { failed })) : message.success(result.message);
            selecting.value = false;
            reload();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_discover_view.batch_failed'));
    } finally {
        loading.hide();
    }
};

const loadProviders = async () => {
    try {
        const result = await getShelfProviderList();
        if (result.status === StatusCodes.SUCCESS) {
            providers.value = (result.data.providers ?? []).filter((provider) => provider.configured);
            params.country ??= result.data.default_region ?? null;
        }
    } catch {
        providers.value = [];
    }
};

loadOptions();
loadProviders();
load();
</script>

<style lang="scss" scoped>
// The layout does not scroll the page: the header stays, the tab's content scrolls under it.
.shelf_discover {
    display: flex;
    flex-direction: column;
    padding: 16px 16px 0;
    height: calc(100vh - 110px);
    box-sizing: border-box;
}

.shelf_discover_body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 2px 2px 16px;
}

.shelf_discover_toolbar,
.shelf_discover_filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
}

.shelf_discover_alert {
    margin-bottom: 12px;
}

.shelf_discover_heading {
    margin-top: 18px;
}
</style>
