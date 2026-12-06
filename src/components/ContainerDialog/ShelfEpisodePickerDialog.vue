<template>
    <!-- Tick episodes of a title from My Shelf, without opening its page. Same grid and requests as the title page. -->
    <Dialog v-model="dialogVisible" :title="data?.name ?? $t('shelf.components.episode_picker_dialog.title')" width="720px" @close="handleClose">
        <ASpin :spinning="loading">
            <div v-if="progress" class="shelf_episode_picker_progress">{{ $t('shelf.components.episode_picker_dialog.progress', progress) }}</div>
            <ATabs v-if="seasons.length" v-model:activeKey="seasonTab" size="small">
                <ATabPane v-for="season in seasons" :key="season.id" :tab="seasonLabel(season)">
                    <UnitGrid :units="season.units" :logs="currentLogs" :editable="canEdit" @toggle="handleToggle" @mark-up-to="handleMarkUpTo" />
                </ATabPane>
            </ATabs>
            <AEmpty v-else-if="!loading" :description="$t('shelf.components.episode_picker_dialog.no_episodes')" />
            <div class="shelf_episode_picker_hint">{{ $t('shelf.components.episode_picker_dialog.hint') }}</div>
        </ASpin>
    </Dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { Empty as AEmpty, Spin as ASpin, TabPane as ATabPane, Tabs as ATabs } from 'ant-design-vue';
import { checkPermission, Dialog, getI18nInstance, StatusCodes, useMessage } from '@plugin-platform/core-ui';
import UnitGrid from '../Poster/UnitGrid.vue';
import { getShelfTitleById, markShelfUnitsUpTo, startShelfRun, toggleShelfUnit } from '../../api';

const emit = defineEmits(['success']);

const props = defineProps({
    // The My Shelf card: { id, name }.
    data: { type: Object, default: null },
});

const dialogVisible = defineModel();

const i18n = getI18nInstance();
const message = useMessage();

const loading = ref(false);
const seasons = ref([]);
const record = ref(null);
const seasonTab = ref(null);
// Something was ticked: My Shelf reloads when the dialog closes.
const changed = ref(false);

const canEdit = computed(() => checkPermission('shelf_record:edit'));

const runId = computed(() => record.value?.user_title?.current_run_id ?? null);

const currentRun = computed(() => record.value?.runs?.find((run) => run.id === runId.value) ?? null);

const currentLogs = computed(() => (runId.value ? (record.value?.logs?.[runId.value] ?? {}) : {}));

const progress = computed(() => (currentRun.value ? { count: currentRun.value.progress.progress_count, total: currentRun.value.progress.progress_total } : null));

const seasonLabel = (season) => season.name || i18n.global.t('shelf.views.title_detail.season', { no: season.season_no });

const load = async () => {
    if (!props.data?.id) return;
    loading.value = true;
    try {
        const result = await getShelfTitleById({ id: props.data.id });
        if (result.status === StatusCodes.SUCCESS) {
            seasons.value = result.data.seasons ?? [];
            record.value = result.data.record ?? null;
            // Open on the season being watched, else the first regular season.
            const watching = seasons.value.find((season) => season.id === currentRun.value?.season_id);
            seasonTab.value = (watching ?? seasons.value.find((season) => season.season_no > 0) ?? seasons.value[0])?.id ?? null;
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.episode_picker_dialog.load_failed'));
    } finally {
        loading.value = false;
    }
};

const send = async (request, payload) => {
    loading.value = true;
    try {
        const result = await request(payload);
        if (result.status === StatusCodes.SUCCESS) {
            if (result.data?.record !== undefined) record.value = result.data.record;
            changed.value = true;

            return true;
        }
        message.error(result.message);
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.episode_picker_dialog.save_failed'));
    } finally {
        loading.value = false;
    }

    return false;
};

// A title saved as "want to watch" has no watch yet: the first tick starts Watch 1.
const ensureRun = async () => {
    if (currentRun.value) return runId.value;
    if (!(await send(startShelfRun, { title_id: props.data.id }))) return null;

    return currentRun.value ? runId.value : null;
};

const handleToggle = async (unit, completed) => {
    const id = await ensureRun();
    if (id) await send(toggleShelfUnit, { run_id: id, unit_id: unit.id, is_completed: completed });
};

const handleMarkUpTo = async (unit) => {
    const id = await ensureRun();
    if (id) await send(markShelfUnitsUpTo, { run_id: id, unit_id: unit.id });
};

const handleClose = () => {
    if (changed.value) emit('success');
    changed.value = false;
};

watch(
    () => dialogVisible.value,
    (visible) => {
        if (!visible) return;
        seasons.value = [];
        record.value = null;
        changed.value = false;
        load();
    },
    { immediate: true },
);
</script>

<style lang="scss" scoped>
.shelf_episode_picker_progress {
    margin-bottom: 6px;
    color: #666;
}

.shelf_episode_picker_hint {
    margin-top: 10px;
    font-size: 12px;
    color: #888;
}
</style>
