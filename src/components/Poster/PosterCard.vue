<template>
    <!-- One title as a poster: the picture identifies it. Actions show on hover and on keyboard focus. -->
    <!-- Border: orange when episodes came out today, blue while still airing, green when every episode is out. -->
    <div class="shelf_poster_card" :class="[{ shelf_poster_card_compact: compact }, releaseClass]">
        <button type="button" class="shelf_poster_card_open" :aria-label="$t('shelf.components.poster_card.open', { name: card.name })" @click="emit('open', card)">
            <div class="shelf_poster_card_image">
                <img v-if="card.poster_url" :src="card.poster_url" :alt="card.name" loading="lazy" referrerpolicy="no-referrer" />
                <div v-else class="shelf_poster_card_placeholder">{{ initials }}</div>
                <ATag v-if="statusLabel" class="shelf_poster_card_status" :color="statusColor">{{ statusLabel }}</ATag>
                <ATag v-else-if="card.in_library === false" class="shelf_poster_card_status shelf_poster_card_new">{{ $t('shelf.components.poster_card.not_in_library') }}</ATag>
                <span v-if="card.released_today" class="shelf_poster_card_today">{{ $t('shelf.components.poster_card.released_today', { count: card.released_today }) }}</span>
                <span v-if="card.my?.is_favorite" class="shelf_poster_card_favorite" :aria-label="$t('shelf.components.poster_card.favorite')"><HeartFilled /></span>
            </div>
            <div class="shelf_poster_card_body">
                <div class="shelf_poster_card_name" :title="card.name">{{ card.name }}</div>
                <div class="shelf_poster_card_meta">
                    <span v-if="card.year">{{ card.year }}</span>
                    <span v-if="typeLabel">{{ typeLabel }}</span>
                </div>
                <!-- Episodes out (green when every episode is out). -->
                <div v-if="releaseText" class="shelf_poster_card_release">
                    <ATag :color="releaseComplete ? 'green' : 'blue'">{{ releaseText }}</ATag>
                </div>
                <AProgress v-if="showProgress" :percent="progressPercent" :show-info="false" size="small" :stroke-color="progressColor" />
                <div v-if="showProgress" class="shelf_poster_card_progress">{{ $t('shelf.components.poster_card.progress', { count: card.my.progress_count, total: card.my.progress_total }) }}</div>
                <slot name="extra" :card="card" />
            </div>
        </button>
        <!-- Always-visible buttons under the text (My Shelf: +1, episodes, watched). -->
        <div v-if="$slots.footer" class="shelf_poster_card_footer">
            <slot name="footer" :card="card" />
        </div>
        <div v-if="$slots.actions" class="shelf_poster_card_actions">
            <slot name="actions" :card="card" />
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue';
import { Progress as AProgress, Tag as ATag } from 'ant-design-vue';
import { HeartFilled } from '@ant-design/icons-vue';
import { getI18nInstance, getLabelFromValue } from '@plugin-platform/core-ui';

const props = defineProps({
    card: { type: Object, required: true },
    typeOptions: { type: Array, default: () => [] },
    statusOptions: { type: Array, default: () => [] },
    compact: { type: Boolean, default: false },
});

const emit = defineEmits(['open']);

const i18n = getI18nInstance();

// Colours of the shelf status, by enum value.
const STATUS_COLORS = { interested: 'blue', waiting: 'gold', in_progress: 'green', completed: 'purple', dropped: 'default' };

const initials = computed(() => (props.card.name ?? '?').slice(0, 2));

const typeLabel = computed(() => (props.card.type ? getLabelFromValue(props.card.type, props.typeOptions) || props.card.type : ''));

const statusLabel = computed(() => (props.card.my?.status ? getLabelFromValue(props.card.my.status, props.statusOptions) : ''));

const statusColor = computed(() => STATUS_COLORS[props.card.my?.status] ?? 'default');

// Every episode is out (the title finished airing, or the released count reached the total).
const releaseComplete = computed(() => props.card.release_complete === true);

// Only cards that carry release data (My Shelf) get a coloured border.
const releaseClass = computed(() => {
    if (props.card.released_today > 0) return 'shelf_poster_card_border_today';
    if (props.card.release_complete === true) return 'shelf_poster_card_border_complete';
    if (props.card.release_complete === false) return 'shelf_poster_card_border_airing';

    return '';
});

const releaseText = computed(() => {
    const { released_units: released, total_units: total } = props.card;
    if (!released && !total) return '';
    if (total && released >= total) return i18n.global.t('shelf.components.poster_card.released_all', { total });

    return total ? i18n.global.t('shelf.components.poster_card.released_of', { count: released, total }) : i18n.global.t('shelf.components.poster_card.released', { count: released });
});

const showProgress = computed(() => props.card.my && props.card.my.progress_total > 0 && props.card.my.status !== 'interested');

const progressPercent = computed(() => Math.round(((props.card.my?.progress_count ?? 0) / Math.max(1, props.card.my?.progress_total ?? 1)) * 100));

const progressColor = computed(() => (props.card.my?.status === 'completed' ? '#722ed1' : '#52c41a'));
</script>

<style lang="scss" scoped>
.shelf_poster_card {
    position: relative;
    // The poster is 2:3 of the card width; cqw lets the actions sit on its bottom edge.
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    border-radius: 8px;
    overflow: hidden;
    background: var(--ant-color-bg-container, #fff);
    box-shadow: 0 1px 3px rgb(0 0 0 / 12%);
    transition: box-shadow 0.2s;

    &:hover,
    &:focus-within {
        box-shadow: 0 4px 14px rgb(0 0 0 / 18%);
    }

    &:hover .shelf_poster_card_actions,
    &:focus-within .shelf_poster_card_actions {
        opacity: 1;
        pointer-events: auto;
    }
}

.shelf_poster_card_open {
    display: flex;
    flex-direction: column;
    padding: 0;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: pointer;
    color: inherit;
}

.shelf_poster_card_image {
    position: relative;
    aspect-ratio: 2 / 3;
    background: #f0f0f0;

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }
}

.shelf_poster_card_placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    font-size: 28px;
    color: #999;
}

.shelf_poster_card_status {
    position: absolute;
    top: 6px;
    left: 6px;
    margin: 0;
    box-shadow: 0 1px 3px rgb(0 0 0 / 30%);
}

// Not in the library yet: a solid tag, readable on any poster.
.shelf_poster_card_new {
    color: #fff;
    background: rgb(0 0 0 / 65%);
    border-color: transparent;
}

.shelf_poster_card_favorite {
    position: absolute;
    top: 6px;
    right: 8px;
    color: #eb2f96;
}

// A frame over the whole card (poster included); it takes no space, so the grid does not shift.
.shelf_poster_card_border_today,
.shelf_poster_card_border_airing,
.shelf_poster_card_border_complete {
    &::after {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 1;
        border: 2px solid var(--shelf-poster-border);
        border-radius: 8px;
        pointer-events: none;
    }
}

.shelf_poster_card_border_today {
    --shelf-poster-border: #fa8c16;

    &::after {
        border-width: 3px;
    }
}

.shelf_poster_card_border_airing {
    --shelf-poster-border: #1677ff;
}

.shelf_poster_card_border_complete {
    --shelf-poster-border: #52c41a;
}

// Episodes out today, on the poster's bottom-left corner.
.shelf_poster_card_today {
    position: absolute;
    bottom: 8px;
    left: 8px;
    padding: 0 8px;
    border-radius: 10px;
    font-size: 12px;
    font-weight: 600;
    line-height: 20px;
    color: #fff;
    background: #fa541c;
    box-shadow: 0 1px 3px rgb(0 0 0 / 30%);
}

.shelf_poster_card_body {
    padding: 6px 8px 8px;
}

.shelf_poster_card_name {
    font-weight: 600;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.shelf_poster_card_meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 12px;
    color: #888;
}

.shelf_poster_card_release {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin: 4px 0 2px;

    :deep(.ant-tag) {
        margin: 0;
        font-size: 11px;
        line-height: 18px;
    }
}

.shelf_poster_card_progress {
    font-size: 12px;
    color: #666;
}

.shelf_poster_card_actions {
    position: absolute;
    top: calc(150cqw - 34px);
    right: 6px;
    display: flex;
    gap: 6px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s;
}

.shelf_poster_card_footer {
    display: flex;
    gap: 6px;
    margin-top: auto;
    padding: 0 8px 8px;
}

.shelf_poster_card_compact .shelf_poster_card_meta {
    display: none;
}
</style>
