<template>
    <div v-if="checkPermission('shelf_record:list')" class="shelf_title_detail">
        <div v-loading="pageLoading">
            <template v-if="title">
                <BannerHero :name="title.name" :subtitle="title.original_name !== title.name ? title.original_name : ''" :poster-url="title.poster_url" :banner-url="title.banner_url ?? title.backdrop_url">
                    <template #meta>
                        <ProviderRatings :items="ratings" />
                        <ATag v-if="title.type" color="blue">{{ label(title.type, options.type) }}</ATag>
                        <ATag v-if="title.year">{{ title.year }}</ATag>
                        <ATag v-if="title.country">{{ label(title.country, options.country) }}</ATag>
                        <ATag v-if="title.release_status" :color="title.release_status === 'ongoing' ? 'green' : 'default'">{{ label(title.release_status, options.release_status) }}</ATag>
                        <ATag v-for="genre in title.genres" :key="genre" color="purple">{{ label(genre, options.genre) }}</ATag>
                        <ATag v-if="title.length_value && title.length_unit === 'second'">{{ $t('shelf.views.shelf_title_detail_view.minutes', { count: Math.round(title.length_value / 60) }) }}</ATag>
                    </template>
                    <template #actions>
                        <template v-if="!record && checkPermission('shelf_record:create')">
                            <AButton type="primary" @click="saveRecord({ status: 'interested' })">
                                <PlusOutlined />
                                {{ $t('shelf.views.shelf_title_detail_view.want') }}
                            </AButton>
                            <AButton @click="handleMarkWatched">
                                <CheckOutlined />
                                {{ $t('shelf.views.shelf_title_detail_view.watched') }}
                            </AButton>
                        </template>
                        <template v-if="record && canEditRecord">
                            <ASelect :value="record.user_title.status" :options="options.user_title_status ?? []" style="width: 130px" @change="(status) => saveRecord({ status })" />
                            <ARate
                                :value="(record.user_title.rating ?? 0) / 2"
                                allow-half
                                :aria-label="$t('shelf.views.shelf_title_detail_view.rating')"
                                @change="(value) => saveRecord({ rating: value ? Math.round(value * 2) : null })"
                            />
                            <AButton :aria-label="$t('shelf.views.shelf_title_detail_view.favorite')" @click="saveRecord({ is_favorite: !record.user_title.is_favorite })">
                                <HeartFilled v-if="record.user_title.is_favorite" style="color: #eb2f96" />
                                <HeartOutlined v-else />
                            </AButton>
                            <AButton v-if="!record.user_title.is_completed" @click="handleMarkWatched">
                                <CheckOutlined />
                                {{ $t('shelf.views.shelf_title_detail_view.watched') }}
                            </AButton>
                        </template>
                        <ADropdown v-if="adminActions.length">
                            <AButton>
                                <SettingOutlined />
                                {{ $t('shelf.views.shelf_title_detail_view.manage') }}
                            </AButton>
                            <template #overlay>
                                <AMenu @click="({ key }) => handleAdminAction(key)">
                                    <AMenuItem v-for="action in adminActions" :key="action">{{ $t(`shelf.views.shelf_title_detail_view.admin.${action}`) }}</AMenuItem>
                                </AMenu>
                            </template>
                        </ADropdown>
                    </template>
                </BannerHero>

                <!-- The summary: comfortable to read, folded to a few lines when long. -->
                <div v-if="title.summary" class="shelf_title_detail_summary" :class="{ shelf_title_detail_summary_folded: summaryLong && !summaryOpen }">
                    <p>{{ title.summary }}</p>
                    <AButton v-if="summaryLong" type="link" size="small" class="shelf_title_detail_summary_toggle" @click="summaryOpen = !summaryOpen">
                        {{ summaryOpen ? $t('shelf.views.shelf_title_detail_view.summary_less') : $t('shelf.views.shelf_title_detail_view.summary_more') }}
                    </AButton>
                </div>

                <!-- My watch runs: each rewatch is a run; the grid shows the current run. -->
                <section v-if="record" class="shelf_title_detail_section">
                    <div class="shelf_title_detail_runs">
                        <span>{{ $t('shelf.views.shelf_title_detail_view.run') }}</span>
                        <ASelect v-model:value="runId" :options="runOptions" style="width: 220px" @change="handleRunChange" />
                        <span v-if="currentRun" class="shelf_title_detail_progress">
                            {{ $t('shelf.views.shelf_title_detail_view.progress', { count: currentRun.progress.progress_count, total: currentRun.progress.progress_total, released: currentRun.progress.released_total }) }}
                        </span>
                        <template v-if="canEditRecord">
                            <!-- A new watch record covers the whole title or one season (e.g. only season 3). -->
                            <ADropdown :trigger="['click']">
                                <AButton size="small">
                                    <PlusOutlined />
                                    {{ $t('shelf.views.shelf_title_detail_view.new_run') }}
                                </AButton>
                                <template #overlay>
                                    <AMenu @click="({ key }) => handleStartRun(key === 'all' ? null : Number(key))">
                                        <AMenuItem key="all">{{ $t('shelf.views.shelf_title_detail_view.run_scope_all') }}</AMenuItem>
                                        <AMenuItem v-for="season in seasons" :key="String(season.id)">{{ seasonLabel(season) }}</AMenuItem>
                                    </AMenu>
                                </template>
                            </ADropdown>
                            <ASelect v-if="currentRun" :value="currentRun.status" :options="options.run_status ?? []" size="small" style="width: 120px" @change="(status) => handleUpdateRun({ status })" />
                            <AButton v-if="currentRun && checkPermission('shelf_record:delete')" size="small" danger @click="handleDeleteRun">{{ $t('shelf.views.shelf_title_detail_view.delete_run') }}</AButton>
                        </template>
                    </div>
                    <ATextarea
                        v-if="canEditRecord"
                        v-model:value="note"
                        :rows="2"
                        :maxlength="2000"
                        :placeholder="$t('shelf.views.shelf_title_detail_view.note')"
                        class="shelf_title_detail_note"
                        @blur="note !== (record.user_title.note ?? '') && saveRecord({ note })"
                    />
                </section>

                <section class="shelf_title_detail_section">
                    <div class="shelf_title_detail_heading">
                        <h3>{{ $t('shelf.views.shelf_title_detail_view.episodes') }}</h3>
                        <AButton v-if="checkPermission('shelf_title:edit')" size="small" @click="openSeasonDialog(null)">
                            <PlusOutlined />
                            {{ $t('shelf.views.shelf_title_detail_view.add_season') }}
                        </AButton>
                        <AButton v-if="checkPermission('shelf_release_report:create') && seasons.length" size="small" @click="openReportDialog">{{ $t('shelf.views.shelf_title_detail_view.report_release') }}</AButton>
                    </div>
                    <ATabs v-if="seasons.length" v-model:activeKey="seasonTab">
                        <ATabPane v-for="season in seasons" :key="season.id" :tab="seasonLabel(season)">
                            <div class="shelf_title_detail_season_info">
                                <span>{{ $t('shelf.views.shelf_title_detail_view.released', { count: season.released_up_to ?? 0, total: season.unit_count ?? '?' }) }}</span>
                                <span v-if="season.release_note">· {{ season.release_note }}</span>
                                <span v-if="season.first_release_date">· {{ season.first_release_date }}</span>
                                <AButton v-if="checkPermission('shelf_title:edit')" size="small" type="link" @click="openSeasonDialog(season)">{{ $t('shelf.views.shelf_title_detail_view.edit_season') }}</AButton>
                                <ARadioGroup v-model:value="episodeView" size="small" button-style="solid" class="shelf_title_detail_view_switch">
                                    <ARadioButton value="grid">{{ $t('shelf.views.shelf_title_detail_view.view_grid') }}</ARadioButton>
                                    <ARadioButton value="schedule">{{ $t('shelf.views.shelf_title_detail_view.view_schedule') }}</ARadioButton>
                                    <ARadioButton value="calendar">{{ $t('shelf.views.shelf_title_detail_view.view_calendar') }}</ARadioButton>
                                </ARadioGroup>
                            </div>
                            <UnitGrid
                                v-if="episodeView === 'grid'"
                                :units="season.units"
                                :logs="currentLogs"
                                :editable="Boolean(record) && canEditRecord"
                                legend
                                @toggle="handleToggleUnit"
                                @mark-up-to="handleMarkUpTo"
                                @position="openPositionDialog"
                            />
                            <ShelfUnitScheduleTable v-else-if="episodeView === 'schedule'" :units="season.units" :logs="currentLogs" />
                            <ShelfUnitCalendar v-else :units="season.units" :logs="currentLogs" />
                            <div v-if="!record && checkPermission('shelf_record:create')" class="shelf_title_detail_hint">{{ $t('shelf.views.shelf_title_detail_view.add_first') }}</div>
                        </ATabPane>
                    </ATabs>
                    <AEmpty v-else :description="$t('shelf.views.shelf_title_detail_view.no_episodes')" />
                </section>

                <section v-if="credits.length" class="shelf_title_detail_section">
                    <h3>{{ $t('shelf.views.shelf_title_detail_view.credits') }}</h3>
                    <div class="shelf_title_detail_credits">
                        <PersonChip v-for="credit in credits" :key="credit.id" :person="credit" :role-options="options.credit_role" @open="openPerson(credit.person_id)" />
                    </div>
                </section>

                <section v-if="externalIds.length" class="shelf_title_detail_section">
                    <h3>{{ $t('shelf.views.shelf_title_detail_view.sources') }}</h3>
                    <div v-for="source in externalIds" :key="source.id" class="shelf_title_detail_source">
                        <a v-if="source.url" :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.provider_label }} #{{ source.external_id }}</a>
                        <span v-else>{{ source.provider_label }} #{{ source.external_id }}</span>
                        <ATag v-if="title.primary_provider === source.provider" color="gold">{{ $t('shelf.views.shelf_title_detail_view.primary') }}</ATag>
                        <ATag v-if="source.sync_status" :color="source.sync_status === 'success' ? 'green' : 'red'">{{ source.sync_status }}</ATag>
                        <span v-if="source.last_synced_at" class="shelf_title_detail_muted">{{ source.last_synced_at ? $d(source.last_synced_at, 'long') : '' }}</span>
                        <AButton v-if="checkPermission('shelf_title:sync') && title.primary_provider !== source.provider" size="small" type="link" @click="handleSetPrimary(source.provider)">
                            {{ $t('shelf.views.shelf_title_detail_view.set_primary') }}
                        </AButton>
                    </div>
                </section>

                <ProviderAttribution :items="attributions" />
            </template>
        </div>

        <!-- @standard-exception view.wiring: edits the title of this page (shelf_title:edit, another resource than the page's shelf_record:list); it reloads the page, which has no table -->
        <EditShelfTitleDialog v-if="checkPermission('shelf_title:edit')" v-model="dialogStates.edit.visible" :data="dialogStates.edit.data" @success="reload" @close="clearRouteAction" />
        <!-- @standard-exception view.wiring: edits a season of the loaded title (shelf_title:edit); it gets the season and its episodes from this page, which the URL cannot carry -->
        <EditShelfSeasonDialog v-if="checkPermission('shelf_title:edit')" v-model="dialogStates.season.visible" :data="dialogStates.season.data" @success="reload" />
        <!-- @standard-exception view.wiring: merges a duplicate into the title of this page (shelf_title:merge); it starts from the loaded title's name and reloads the page -->
        <MergeShelfTitlesDialog v-if="checkPermission('shelf_title:merge')" v-model="dialogStates.merge.visible" :data="dialogStates.merge.data" @success="reload" />
        <!-- @standard-exception view.wiring: reports a release of the loaded seasons (shelf_release_report:create); the seasons come from this page, which the URL cannot carry -->
        <ReportShelfReleaseDialog v-if="checkPermission('shelf_release_report:create')" v-model="dialogStates.report.visible" :data="dialogStates.report.data" />
        <!-- @standard-exception view.wiring: saves the position inside an episode of the current watch record (shelf_record:edit); the run, episode and log come from this page -->
        <SaveShelfUnitPositionDialog v-if="checkPermission('shelf_record:edit')" v-model="dialogStates.position.visible" :data="dialogStates.position.data" @success="applyResult" />
        <input ref="fileInputRef" type="file" accept="image/*" hidden @change="handleFileChosen" />
    </div>
    <div v-else>
        <NoPermission />
    </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
    Button as AButton,
    Dropdown as ADropdown,
    Empty as AEmpty,
    Menu as AMenu,
    MenuItem as AMenuItem,
    RadioButton as ARadioButton,
    RadioGroup as ARadioGroup,
    Rate as ARate,
    Select as ASelect,
    TabPane as ATabPane,
    Tabs as ATabs,
    Tag as ATag,
    Textarea as ATextarea,
} from 'ant-design-vue';
import { CheckOutlined, HeartFilled, HeartOutlined, PlusOutlined, SettingOutlined } from '@ant-design/icons-vue';
import {
    checkPermission,
    getI18nInstance,
    getLabelFromValue,
    getRouterInstance,
    NoPermission,
    StatusCodes,
    useConfirmDialog,
    useDialogManager,
    useLoading,
    useMessage,
    useRouteActionHandler,
} from '@plugin-platform/core-ui';
import BannerHero from '../components/Poster/BannerHero.vue';
import PersonChip from '../components/Poster/PersonChip.vue';
import ProviderAttribution from '../components/Poster/ProviderAttribution.vue';
import ProviderRatings from '../components/Poster/ProviderRatings.vue';
import UnitGrid from '../components/Poster/UnitGrid.vue';
import ShelfUnitScheduleTable from '../components/Table/ShelfUnitScheduleTable.vue';
import ShelfUnitCalendar from '../components/Calendar/ShelfUnitCalendar.vue';
import EditShelfTitleDialog from '../components/ContainerDialog/EditShelfTitleDialog.vue';
import EditShelfSeasonDialog from '../components/ContainerDialog/EditShelfSeasonDialog.vue';
import MergeShelfTitlesDialog from '../components/ContainerDialog/MergeShelfTitlesDialog.vue';
import ReportShelfReleaseDialog from '../components/ContainerDialog/ReportShelfReleaseDialog.vue';
import SaveShelfUnitPositionDialog from '../components/ContainerDialog/SaveShelfUnitPositionDialog.vue';
import { useShelfOptions } from '../composables';
import {
    deleteShelfRun,
    deleteShelfTitle,
    getShelfTitleById,
    markShelfTitleWatched,
    markShelfUnitsUpTo,
    saveShelfUserTitle,
    setShelfCurrentRun,
    setShelfPrimaryProvider,
    startShelfRun,
    syncShelfTitle,
    toggleShelfUnit,
    updateShelfRun,
    uploadShelfTitleImage,
} from '../api';

const route = useRoute();
const router = getRouterInstance();
const i18n = getI18nInstance();
const message = useMessage();
const loading = useLoading();
const confirm = useConfirmDialog();
const { options, loadOptions } = useShelfOptions();
const { dialogStates, openEditDialog, openSeasonDialog: openSeason, openMergeDialog, openReportDialog: openReport, openPositionDialog: openPosition } = useDialogManager(['edit', 'season', 'merge', 'report', 'position']);

const { clearRouteAction, setRouteAction } = useRouteActionHandler({
    // @standard-exception view.wiring: reopens the Edit Title dialog of this page from the URL; the dialog is wired by hand (see the template)
    edit: { permission: 'shelf_title:edit', handler: ({ id }) => openEditDialog({ id }) },
});

const titleId = computed(() => route.params.title_id ?? null);

const pageLoading = ref(false);
const title = ref(null);
const seasons = ref([]);
const credits = ref([]);
const externalIds = ref([]);
const attributions = ref([]);
const ratings = ref([]);
const record = ref(null);
const runId = ref(null);
const seasonTab = ref(null);
const note = ref('');
// Episodes as the tick grid or as the release schedule table.
const episodeView = ref('grid');
const summaryOpen = ref(false);
const summaryLong = computed(() => (title.value?.summary ?? '').length > 220);
const fileInputRef = ref();
const uploadKind = ref('poster');

const label = (value, list) => getLabelFromValue(value, list ?? []) || value;

const canEditRecord = computed(() => checkPermission('shelf_record:edit'));

const currentRun = computed(() => record.value?.runs?.find((run) => run.id === runId.value) ?? null);

const currentLogs = computed(() => (runId.value ? (record.value?.logs?.[runId.value] ?? {}) : {}));

const runOptions = computed(() =>
    (record.value?.runs ?? []).map((run) => ({
        value: run.id,
        label: [i18n.global.t('shelf.views.shelf_title_detail_view.run_no', { no: run.run_no }), runScopeLabel(run), label(run.status, options.value.run_status)].join(' · '),
    })),
);

const adminActions = computed(() =>
    [
        checkPermission('shelf_title:edit') && 'edit',
        checkPermission('shelf_title:edit') && 'upload_poster',
        checkPermission('shelf_title:edit') && 'upload_banner',
        checkPermission('shelf_title:sync') && externalIds.value.length && 'sync',
        checkPermission('shelf_title:merge') && 'merge',
        checkPermission('shelf_title:delete') && 'delete',
    ].filter(Boolean),
);

// The part of the title a watch record covers.
const runScopeLabel = (run) => {
    const season = run.season_id ? seasons.value.find((item) => item.id === run.season_id) : null;

    return season ? seasonLabel(season) : i18n.global.t('shelf.views.shelf_title_detail_view.run_scope_all');
};

const seasonLabel = (season) => season.name || i18n.global.t('shelf.views.shelf_title_detail_view.season', { no: season.season_no });

const applyRecord = (value) => {
    record.value = value;
    note.value = value?.user_title?.note ?? '';
    const current = value?.user_title?.current_run_id ?? null;
    runId.value = value?.runs?.some((run) => run.id === runId.value) ? runId.value : current;
};

const initData = async () => {
    if (!titleId.value) return;
    pageLoading.value = true;
    try {
        const result = await getShelfTitleById({ id: titleId.value });
        if (result.status === StatusCodes.SUCCESS) {
            title.value = result.data.title;
            seasons.value = result.data.seasons ?? [];
            credits.value = result.data.credits ?? [];
            externalIds.value = result.data.external_ids ?? [];
            attributions.value = result.data.attributions ?? [];
            ratings.value = result.data.ratings ?? [];
            applyRecord(result.data.record);
            if (!seasons.value.some((season) => season.id === seasonTab.value)) {
                const watching = seasons.value.find((season) => season.id === currentRun.value?.season_id);
                seasonTab.value = (watching ?? seasons.value.find((season) => season.season_no > 0) ?? seasons.value[0])?.id ?? null;
            }
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_title_detail_view.load_failed'));
    } finally {
        pageLoading.value = false;
    }
};

const reload = () => initData();

/** Every record write returns { card, record }: the page takes the new record without reloading. */
const applyResult = (data) => {
    if (data?.record !== undefined) applyRecord(data.record);
    if (data?.card) title.value = { ...title.value, ...data.card };
};

const run = async (request, payload, { success = false } = {}) => {
    loading.show();
    try {
        const result = await request(payload);
        if (result.status === StatusCodes.SUCCESS) {
            applyResult(result.data);
            if (success && result.message) message.success(result.message);

            return result.data;
        }
        message.error(result.message);
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_title_detail_view.save_failed'));
    } finally {
        loading.hide();
    }

    return null;
};

const saveRecord = (input) => run(saveShelfUserTitle, { title_id: title.value.id, ...input });

const handleMarkWatched = async () => {
    if (!(await confirm.confirm(i18n.global.t('shelf.views.shelf_title_detail_view.watched_confirmation.title'), i18n.global.t('shelf.views.shelf_title_detail_view.watched_confirmation.message'), { width: 500 }))) {
        message.info(i18n.global.t('shelf.views.shelf_title_detail_view.watched_confirmation.cancel'));

        return;
    }
    await run(markShelfTitleWatched, { title_id: title.value.id }, { success: true });
};

const handleRunChange = (value) => run(setShelfCurrentRun, { run_id: value });

const handleStartRun = async (seasonId = null) => {
    const data = await run(startShelfRun, { title_id: title.value.id, season_id: seasonId }, { success: true });
    if (data?.record) runId.value = data.record.user_title.current_run_id;
};

const handleUpdateRun = (input) => run(updateShelfRun, { run_id: runId.value, ...input });

const handleDeleteRun = async () => {
    if (
        !(await confirm.confirm(i18n.global.t('shelf.views.shelf_title_detail_view.delete_run_confirmation.title'), i18n.global.t('shelf.views.shelf_title_detail_view.delete_run_confirmation.message'), { width: 500 }))
    ) {
        message.info(i18n.global.t('shelf.views.shelf_title_detail_view.delete_run_confirmation.cancel'));

        return;
    }
    runId.value = null;
    await run(deleteShelfRun, { run_id: currentRun.value?.id ?? record.value?.user_title?.current_run_id }, { success: true });
};

// A title saved as "want to watch" has no watch yet: the first tick starts Watch 1.
const ensureRun = async () => {
    if (currentRun.value) return runId.value;
    const data = await run(startShelfRun, { title_id: title.value.id });
    if (data?.record) runId.value = data.record.user_title.current_run_id;

    return currentRun.value ? runId.value : null;
};

const handleToggleUnit = async (unit, completed) => {
    const id = await ensureRun();
    if (id) await run(toggleShelfUnit, { run_id: id, unit_id: unit.id, is_completed: completed });
};

const handleMarkUpTo = async (unit) => {
    const id = await ensureRun();
    if (id) await run(markShelfUnitsUpTo, { run_id: id, unit_id: unit.id });
};

const openPositionDialog = async (unit) => {
    const id = await ensureRun();
    if (id) openPosition({ run_id: id, unit, log: currentLogs.value?.[unit.id] ?? null, default_length: title.value?.length_unit === 'second' ? title.value.length_value : null });
};

const openSeasonDialog = (season) => openSeason({ title_id: title.value.id, season, next_season_no: Math.max(0, ...seasons.value.map((item) => item.season_no)) + 1 });

const openReportDialog = () => openReport({ seasons: seasons.value, season_id: seasonTab.value });

const openPerson = (personId) => {
    if (personId && checkPermission('shelf_person:view')) router.push({ path: `/shelf_person/${personId}` });
};

const handleSetPrimary = async (provider) => {
    if (await run(setShelfPrimaryProvider, { title_id: title.value.id, provider }, { success: true })) reload();
};

const handleAdminAction = async (action) => {
    if (action === 'edit') {
        openEditDialog({ id: title.value.id });
        setRouteAction('edit', title.value.id);
    }
    if (action === 'merge') openMergeDialog({ id: title.value.id, name: title.value.name });
    if (action === 'upload_poster' || action === 'upload_banner') {
        uploadKind.value = action === 'upload_poster' ? 'poster' : 'banner';
        fileInputRef.value?.click();
    }
    if (action === 'sync' && (await run(syncShelfTitle, { title_id: title.value.id }, { success: true }))) reload();
    if (action === 'delete') {
        if (!(await confirm.confirm(i18n.global.t('shelf.views.shelf_title_detail_view.delete_confirmation.title'), i18n.global.t('shelf.views.shelf_title_detail_view.delete_confirmation.message'), { width: 500 }))) {
            message.info(i18n.global.t('shelf.views.shelf_title_detail_view.delete_confirmation.cancel'));

            return;
        }
        if (await run(deleteShelfTitle, { id: title.value.id }, { success: true })) router.push({ path: '/shelf' });
    }
};

const handleFileChosen = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const formData = new FormData();
    formData.append('title_id', title.value.id);
    formData.append('kind', uploadKind.value);
    formData.append('file', file);
    if (await run(uploadShelfTitleImage, formData, { success: true })) reload();
};

watch(titleId, () => {
    title.value = null;
    initData();
});

loadOptions();
initData();
</script>

<style lang="scss" scoped>
.shelf_title_detail {
    padding: 16px;
    // The layout does not scroll the page; it scrolls itself (as the other report pages do).
    height: calc(100vh - 110px);
    overflow-y: auto;
    box-sizing: border-box;
}

.shelf_title_detail_summary {
    max-width: 880px;
    margin: 16px 2px;
    padding: 12px 16px;
    border-left: 3px solid #d9d9d9;
    border-radius: 4px;
    background: #fafafa;

    p {
        margin: 0;
        white-space: pre-line;
        font-size: 14px;
        line-height: 1.85;
        letter-spacing: 0.02em;
        color: #333;
    }
}

.shelf_title_detail_summary_folded p {
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.shelf_title_detail_summary_toggle {
    padding: 0;
    margin-top: 4px;
}

.shelf_title_detail_view_switch {
    margin-left: auto;
}

.shelf_title_detail_section {
    margin-top: 18px;
}

.shelf_title_detail_heading,
.shelf_title_detail_runs,
.shelf_title_detail_season_info,
.shelf_title_detail_source {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;

    h3 {
        margin: 0;
    }
}

.shelf_title_detail_season_info {
    margin-bottom: 10px;
    color: #666;
}

.shelf_title_detail_note {
    margin-top: 10px;
    max-width: 640px;
}

.shelf_title_detail_progress,
.shelf_title_detail_muted,
.shelf_title_detail_hint {
    color: #888;
    font-size: 12px;
}

.shelf_title_detail_hint {
    margin-top: 8px;
}

.shelf_title_detail_credits {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

.shelf_title_detail_source {
    padding: 4px 0;
}
</style>
