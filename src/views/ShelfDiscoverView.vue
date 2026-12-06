<template>
    <div v-if="checkPermission('shelf_discover:view')" class="shelf_discover">
        <div class="shelf_discover_toolbar">
            <AInputSearch v-model:value="keyword" allow-clear enter-button :placeholder="$t('shelf.views.discover.search')" style="max-width: 420px" @search="handleSearch" />
            <ACheckbox v-if="canImport" v-model:checked="selecting">{{ $t('shelf.views.discover.select') }}</ACheckbox>
            <template v-if="selecting && selected.length">
                <AButton @click="handleBatch('interested')">{{ $t('shelf.views.discover.batch_want', { count: selected.length }) }}</AButton>
                <AButton type="primary" @click="handleBatch('completed')">{{ $t('shelf.views.discover.batch_watched', { count: selected.length }) }}</AButton>
            </template>
        </div>

        <ATabs v-model:activeKey="tab" @change="handleTabChange">
            <ATabPane v-if="searching" key="search" :tab="$t('shelf.views.discover.tabs.search')" />
            <ATabPane v-for="item in TABS" :key="item" :tab="$t(`shelf.views.discover.tabs.${item}`)" />
        </ATabs>

        <div v-if="tab !== 'search' && tab !== 'library' && tab !== 'trending'" class="shelf_discover_filters">
            <AInputNumber v-if="tab === 'year' || tab === 'anime_season'" v-model:value="params.year" :min="1900" :max="2100" :placeholder="$t('shelf.views.discover.year')" @change="reload" />
            <ASelect v-if="tab === 'anime_season'" v-model:value="params.season" :options="seasonOptions" style="width: 120px" @change="reload" />
            <ASelect v-if="tab === 'country'" v-model:value="params.country" :options="options.country ?? []" show-search option-filter-prop="label" style="width: 180px" :placeholder="$t('shelf.views.discover.country')" @change="reload" />
            <ASelect v-if="tab !== 'anime_season'" v-model:value="params.type" :options="options.type_all ?? []" allow-clear style="width: 140px" :placeholder="$t('shelf.views.discover.type')" @change="reload" />
        </div>

        <AAlert v-if="errors.length" type="warning" show-icon closable class="shelf_discover_alert" :message="$t('shelf.views.discover.provider_errors', { providers: errors.join(', ') })" />

        <template v-if="tab === 'search' && localItems.length">
            <h4>{{ $t('shelf.views.discover.in_library') }}</h4>
            <PosterWall :items="localItems" :type-options="options.type_all" :status-options="options.user_title_status" :min-width="130" compact @open="handleOpen" />
            <h4 class="shelf_discover_heading">{{ $t('shelf.views.discover.from_sources') }}</h4>
        </template>

        <PosterWall :items="items" :loading="loading" :has-more="hasMore" :type-options="options.type_all" :status-options="options.user_title_status" @open="handleOpen" @load-more="loadMore">
            <template v-if="selecting" #extra="{ card }">
                <ACheckbox :checked="isSelected(card)" @click.stop @change="toggleSelected(card)">{{ $t('shelf.views.discover.choose') }}</ACheckbox>
            </template>
            <template v-if="canImport" #actions="{ card }">
                <ATooltip v-if="!card.my" :title="$t('shelf.views.discover.tip_want')">
                    <AButton size="small" :aria-label="$t('shelf.views.discover.want')" @click="handleImport(card, 'interested')"><PlusOutlined /></AButton>
                </ATooltip>
                <ATooltip v-if="card.my?.status !== 'completed'" :title="$t('shelf.views.discover.tip_watched')">
                    <AButton size="small" :aria-label="$t('shelf.views.discover.watched')" @click="handleImport(card, 'completed')"><CheckOutlined /></AButton>
                </ATooltip>
            </template>
        </PosterWall>

        <ProviderAttribution :items="providers" />

        <ImportShelfTitleDialog v-if="canImport" v-model="decisionDialog.visible" :data="decisionDialog.data" @success="handleImported" />
        <ShelfTitlePreviewDialog ref="previewDialogRef" v-model="previewDialog.visible" :preview="previewDialog.preview" :loading="previewDialog.loading" :options="options" @import="handlePreviewImport" />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { Alert as AAlert, Button as AButton, Checkbox as ACheckbox, InputNumber as AInputNumber, InputSearch as AInputSearch, Select as ASelect, TabPane as ATabPane, Tabs as ATabs, Tooltip as ATooltip } from 'ant-design-vue';
import { CheckOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { checkPermission, getI18nInstance, getRouterInstance, NoPermission, StatusCodes, useLoading, useMessage } from '@plugin-platform/core-ui';
import PosterWall from '../components/Poster/PosterWall.vue';
import ProviderAttribution from '../components/Poster/ProviderAttribution.vue';
import ImportShelfTitleDialog from '../components/ContainerDialog/ImportShelfTitleDialog.vue';
import ShelfTitlePreviewDialog from '../components/ContainerDialog/ShelfTitlePreviewDialog.vue';
import { useShelfImport } from '../composables/useShelfImport';
import { useShelfOptions } from '../composables/useShelfOptions';
import { batchMarkShelfTitles, getShelfDiscoverList, getShelfProviderList, previewShelfTitle, searchShelfProviders } from '../api';

const TABS = ['trending', 'anime_season', 'year', 'country', 'library'];

const i18n = getI18nInstance();
const router = getRouterInstance();
const message = useMessage();
const pageLoading = useLoading();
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
const loading = ref(false);
const page = ref(1);
const hasMore = ref(false);
const params = reactive({ year: now.getFullYear(), season: currentSeason, country: null, type: null });
const selecting = ref(false);
const selected = ref([]);
const decisionDialog = reactive({ visible: false, data: null });

const canImport = computed(() => checkPermission('shelf_title:import'));

const seasonOptions = computed(() => ['winter', 'spring', 'summer', 'fall'].map((value) => ({ value, label: i18n.global.t(`shelf.views.discover.seasons.${value}`) })));

// Tabs and searches can overlap on a slow backend: only the latest request may write the list.
let requestNo = 0;

const load = async (append = false) => {
    const current = ++requestNo;
    loading.value = true;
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
            hasMore.value = tab.value === 'search' ? (data.items ?? []).length > 0 : Boolean(data.has_more);
        } else {
            message.error(result.message);
        }
    } catch (error) {
        if (current === requestNo) message.error(error?.message || i18n.global.t('shelf.views.discover.load_failed'));
    } finally {
        if (current === requestNo) loading.value = false;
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
        decisionDialog.data = data;
        decisionDialog.visible = true;
    },
});

const handleImported = (data) => applyImported(data, pendingKey.value);

const handleImport = (card, status) => {
    pendingKey.value = card.key;
    importCard(card, status);
};

// The provider card being previewed (nothing is saved until the user adds it).
const previewDialogRef = ref();
const previewDialog = reactive({ visible: false, loading: false, preview: null, card: null });

/** Opening a card: library titles open their page; a provider card opens a preview of the provider's data. */
const handleOpen = async (card) => {
    if (card.title_id || (card.in_library !== false && card.id && !card.refs)) {
        openTitle(card.title_id ?? card.id);

        return;
    }
    const refs = (card.refs ?? []).slice(0, 10);
    if (!refs.length) return;
    Object.assign(previewDialog, { visible: true, loading: true, preview: null, card });
    try {
        const result = await previewShelfTitle({ refs });
        if (previewDialog.card !== card) return;
        if (result.status !== StatusCodes.SUCCESS) {
            message.error(result.message);
            previewDialog.visible = false;

            return;
        }
        if (result.data.title_id) {
            previewDialog.visible = false;
            openTitle(result.data.title_id);

            return;
        }
        previewDialog.preview = result.data.preview;
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.title_preview_dialog.load_failed'));
        previewDialog.visible = false;
    } finally {
        previewDialog.loading = false;
    }
};

const handlePreviewImport = async (status) => {
    const card = previewDialog.card;
    if (!card) return;
    pendingKey.value = card.key;
    await importCard(card, status);
    // Close once the card is in the library, or when the same-name decision dialog takes over.
    const added = items.value.some((item) => item.key === card.key && item.title_id);
    if (added || decisionDialog.visible) previewDialogRef.value?.close();
};

const isSelected = (card) => selected.value.some((item) => item.key === card.key);

const toggleSelected = (card) => {
    selected.value = isSelected(card) ? selected.value.filter((item) => item.key !== card.key) : [...selected.value, card];
};

const handleBatch = async (status) => {
    pageLoading.show();
    try {
        const result = await batchMarkShelfTitles({
            status,
            items: selected.value.map((card) => (card.title_id ? { title_id: card.title_id } : { refs: (card.refs ?? []).slice(0, 10) })),
        });
        if (result.status === StatusCodes.SUCCESS) {
            const failed = result.data.failed?.length ?? 0;
            failed ? message.warning(i18n.global.t('shelf.views.discover.batch_partial', { failed })) : message.success(result.message);
            selecting.value = false;
            reload();
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.discover.batch_failed'));
    } finally {
        pageLoading.hide();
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
.shelf_discover {
    padding: 16px;
    // The layout does not scroll the page; it scrolls itself (as the other report pages do).
    height: calc(100vh - 110px);
    overflow-y: auto;
    box-sizing: border-box;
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
