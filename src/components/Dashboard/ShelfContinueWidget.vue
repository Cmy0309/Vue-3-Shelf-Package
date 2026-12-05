<template>
    <div v-if="checkPermission('shelf_record:list')" class="shelf_continue_widget">
        <ASpin :spinning="loading">
            <AEmpty v-if="!loading && !items.length" :description="$t('shelf.components.shelf_continue_widget.empty')" />
            <button v-for="item in items" :key="item.id" type="button" class="shelf_continue_widget_item" :aria-label="item.name" @click="openTitle(item.id)">
                <img v-if="item.poster_url" :src="item.poster_url" :alt="item.name" referrerpolicy="no-referrer" />
                <span class="shelf_continue_widget_text">
                    <strong>{{ item.name }}</strong>
                    <span v-if="item.next_unit">{{ $t('shelf.components.shelf_continue_widget.next', { label: item.next_unit.label || `EP${item.next_unit.unit_no ?? ''}` }) }}</span>
                    <AProgress :percent="percent(item)" :show-info="false" size="small" />
                </span>
            </button>
        </ASpin>
    </div>
    <DashboardWidgetNoPermission v-else />
</template>

<script setup>
import { ref } from 'vue';
import { Empty as AEmpty, Progress as AProgress, Spin as ASpin } from 'ant-design-vue';
import { checkPermission, DashboardWidgetNoPermission, getI18nInstance, getRouterInstance, StatusCodes, useMessage } from '@plugin-platform/core-ui';
import { getShelfHomeSummary } from '../../api';

defineProps({
    widgetSettings: { type: Object, default: () => ({}) },
});

const i18n = getI18nInstance();
const router = getRouterInstance();
const message = useMessage();

const loading = ref(false);
const items = ref([]);

const percent = (item) => Math.round(((item.my?.progress_count ?? 0) / Math.max(1, item.my?.progress_total ?? 1)) * 100);

const openTitle = (id) => {
    if (checkPermission('shelf_title:view')) router.push({ path: `/shelf_title_detail/${id}` });
};

const initData = async () => {
    if (!checkPermission('shelf_record:list')) return;
    loading.value = true;
    try {
        const result = await getShelfHomeSummary();
        if (result.status === StatusCodes.SUCCESS) {
            items.value = (result.data.continue ?? []).slice(0, 6);
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.components.shelf_continue_widget.load_failed'));
    } finally {
        loading.value = false;
    }
};

initData();
</script>

<style lang="scss" scoped>
.shelf_continue_widget {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 12px;
}

.shelf_continue_widget_item {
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

.shelf_continue_widget_text {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    font-size: 12px;

    strong {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
    }
}
</style>
