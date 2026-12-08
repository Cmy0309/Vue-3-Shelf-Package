<template>
    <!-- A Discover card as its data source describes it. Nothing is saved until the user adds it. -->
    <Dialog ref="dialogRef" v-model="dialogVisible" :title="preview?.name ?? $t('shelf.components.shelf_title_preview_dialog.title')" width="760px" @close="handleCloseDialog">
        <div v-loading="loading">
            <div v-if="preview" class="shelf_title_preview">
                <div class="shelf_title_preview_head">
                    <img v-if="preview.poster_url" class="shelf_title_preview_poster" :src="preview.poster_url" :alt="preview.name" referrerpolicy="no-referrer" />
                    <div class="shelf_title_preview_info">
                        <div v-if="preview.original_name && preview.original_name !== preview.name" class="shelf_title_preview_original">{{ preview.original_name }}</div>
                        <div class="shelf_title_preview_tags">
                            <ProviderRatings :items="preview.ratings ?? []" />
                            <ATag v-if="preview.type" color="blue">{{ label(preview.type, options.type_all) }}</ATag>
                            <ATag v-if="preview.year">{{ preview.year }}</ATag>
                            <ATag v-if="preview.country">{{ label(preview.country, options.country) }}</ATag>
                            <ATag v-if="preview.release_status" :color="preview.release_status === 'ongoing' ? 'green' : 'default'">{{ label(preview.release_status, options.release_status) }}</ATag>
                            <ATag v-if="minutes">{{ $t('shelf.components.shelf_title_preview_dialog.minutes', { count: minutes }) }}</ATag>
                            <ATag v-for="genre in preview.genres" :key="genre" color="purple">{{ genre }}</ATag>
                        </div>
                        <div v-if="preview.first_release_date" class="shelf_title_preview_muted">{{ $t('shelf.components.shelf_title_preview_dialog.first_release', { date: preview.first_release_date }) }}</div>
                        <p v-if="preview.summary" class="shelf_title_preview_summary">{{ preview.summary }}</p>
                    </div>
                </div>

                <template v-if="preview.has_seasons">
                    <h4>{{ $t('shelf.components.shelf_title_preview_dialog.seasons') }}</h4>
                    <ul class="shelf_title_preview_seasons">
                        <li v-for="season in preview.seasons" :key="season.season_no">
                            <strong>{{ season.name || $t('shelf.components.shelf_title_preview_dialog.season_no', { no: season.season_no }) }}</strong>
                            <span v-if="season.unit_count">· {{ $t('shelf.components.shelf_title_preview_dialog.units', { count: season.unit_count }) }}</span>
                            <span v-if="season.first_release_date" class="shelf_title_preview_muted">· {{ season.first_release_date }}</span>
                        </li>
                    </ul>
                </template>

                <template v-if="preview.credits?.length">
                    <h4>{{ $t('shelf.components.shelf_title_preview_dialog.credits') }}</h4>
                    <div class="shelf_title_preview_credits">
                        <div v-for="(credit, index) in preview.credits" :key="index" class="shelf_title_preview_credit">
                            <AAvatar :src="credit.image_url" :size="40">{{ (credit.name ?? '?').slice(0, 1) }}</AAvatar>
                            <div>
                                <div class="shelf_title_preview_credit_name">{{ credit.name }}</div>
                                <div class="shelf_title_preview_muted">{{ credit.character_name || credit.role }}</div>
                            </div>
                        </div>
                    </div>
                </template>

                <div class="shelf_title_preview_source">
                    <span>{{ $t('shelf.components.shelf_title_preview_dialog.source', { provider: preview.provider_label }) }}</span>
                    <a v-if="preview.external_url" :href="preview.external_url" target="_blank" rel="noopener noreferrer">{{ $t('shelf.components.shelf_title_preview_dialog.open_source') }}</a>
                    <div v-if="preview.attribution?.notice" class="shelf_title_preview_muted">{{ preview.attribution.notice }}</div>
                </div>
            </div>
        </div>
        <template v-if="canImport" #footer>
            <TinyButton :disabled="!preview" @click="emit('import', null)">{{ $t('shelf.components.shelf_title_preview_dialog.buttons.add') }}</TinyButton>
            <TinyButton :disabled="!preview" @click="emit('import', 'completed')">{{ $t('shelf.components.shelf_title_preview_dialog.buttons.watched') }}</TinyButton>
            <TinyButton type="primary" :disabled="!preview" @click="emit('import', 'interested')">{{ $t('shelf.components.shelf_title_preview_dialog.buttons.want') }}</TinyButton>
        </template>
    </Dialog>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Button as TinyButton } from '@opentiny/vue';
import { Avatar as AAvatar, Tag as ATag } from 'ant-design-vue';
import { checkPermission, Dialog, getLabelFromValue } from '@plugin-platform/core-ui';
import ProviderRatings from '../Poster/ProviderRatings.vue';

const emit = defineEmits(['import', 'close']);

const props = defineProps({
    // previewShelfTitle().preview, or null while it loads
    preview: { type: [Object, null], default: null },
    loading: { type: Boolean, default: false },
    options: { type: Object, default: () => ({}) },
});

const dialogVisible = defineModel();
const dialogRef = ref();

const canImport = computed(() => checkPermission('shelf_title:import'));

const minutes = computed(() => (props.preview?.length_value && props.preview?.length_unit === 'second' ? Math.round(props.preview.length_value / 60) : null));

const label = (value, options) => getLabelFromValue(value, options ?? []) || value;

const handleCloseDialog = () => {
    emit('close');
};

defineExpose({ close: () => dialogRef.value?.close() });
</script>

<style lang="scss" scoped>
.shelf_title_preview_head {
    display: flex;
    gap: 16px;
}

.shelf_title_preview_poster {
    flex: 0 0 140px;
    width: 140px;
    aspect-ratio: 2 / 3;
    object-fit: cover;
    border-radius: 8px;
}

.shelf_title_preview_info {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.shelf_title_preview_tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.shelf_title_preview_original,
.shelf_title_preview_muted {
    color: #888;
    font-size: 12px;
}

.shelf_title_preview_summary {
    margin: 0;
    white-space: pre-line;
    color: #555;
}

.shelf_title_preview_seasons {
    margin: 0 0 8px;
    padding-left: 18px;
}

.shelf_title_preview_credits {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 10px;
    margin-bottom: 8px;
}

.shelf_title_preview_credit {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

.shelf_title_preview_credit_name {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.shelf_title_preview_source {
    margin-top: 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    font-size: 12px;
}

h4 {
    margin: 16px 0 8px;
}
</style>
