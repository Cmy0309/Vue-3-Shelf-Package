<template>
    <div v-if="checkPermission('shelf_record:list')" class="shelf_person">
        <div v-loading="pageLoading">
            <template v-if="person">
                <div class="shelf_person_header">
                    <AAvatar :src="person.avatar_url || undefined" :size="96">{{ (person.name ?? '?').slice(0, 1) }}</AAvatar>
                    <div>
                        <h2>{{ person.name }}</h2>
                        <div v-if="person.original_name && person.original_name !== person.name" class="shelf_person_muted">{{ person.original_name }}</div>
                        <div class="shelf_person_meta">
                            <ATag v-if="person.known_for_role">{{ label(person.known_for_role, options.credit_role) }}</ATag>
                            <ATag v-if="person.birth_date">{{ person.birth_date }}</ATag>
                            <a v-for="source in person.external_ids" :key="`${source.provider}${source.external_id}`" :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.provider }}</a>
                        </div>
                    </div>
                </div>

                <h3>{{ $t('shelf.views.shelf_person_view.in_library') }}</h3>
                <PosterWall :items="titles" :type-options="options.type" :status-options="options.user_title_status" :min-width="140" @open="openTitle">
                    <template #extra="{ card }">
                        <div class="shelf_person_muted">{{ creditText(card) }}</div>
                    </template>
                </PosterWall>

                <template v-if="providerTitles.length">
                    <h3 class="shelf_person_heading">{{ $t('shelf.views.shelf_person_view.other_works') }}</h3>
                    <PosterWall :items="providerTitles" :type-options="options.type" :status-options="options.user_title_status" :min-width="140" @open="handleOpenProvider">
                        <template v-if="checkPermission('shelf_title:import')" #actions="{ card }">
                            <AButton v-if="!card.my" size="small" :aria-label="$t('shelf.views.shelf_person_view.want')" @click="handleImport(card, 'interested')"><PlusOutlined /></AButton>
                            <AButton v-if="!card.my?.is_completed" size="small" :aria-label="$t('shelf.views.shelf_person_view.watched')" @click="handleImport(card, 'completed')"><CheckOutlined /></AButton>
                        </template>
                    </PosterWall>
                </template>
            </template>
        </div>
        <!-- @standard-exception view.wiring: opened by an import whose title name matches library titles; it carries the import's refs and candidates, which the URL cannot -->
        <ImportShelfTitleDialog v-if="checkPermission('shelf_title:import')" v-model="dialogStates.import.visible" :data="dialogStates.import.data" @success="handleImported" @close="clearRouteAction" />
        <!-- @standard-exception view.wiring: previews another work that is not in the library yet; its refs and the loaded preview cannot be carried by the URL -->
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
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Avatar as AAvatar, Button as AButton, Tag as ATag } from 'ant-design-vue';
import { CheckOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { checkPermission, getI18nInstance, getLabelFromValue, getRouterInstance, NoPermission, StatusCodes, useDialogManager, useMessage, useRouteActionHandler } from '@plugin-platform/core-ui';
import PosterWall from '../components/Poster/PosterWall.vue';
import ImportShelfTitleDialog from '../components/ContainerDialog/ImportShelfTitleDialog.vue';
import ShelfTitlePreviewDialog from '../components/ContainerDialog/ShelfTitlePreviewDialog.vue';
import { useShelfImport, useShelfTitlePreview, useShelfOptions } from '../composables';
import { getShelfPersonById } from '../api';

const route = useRoute();
const router = getRouterInstance();
const i18n = getI18nInstance();
const message = useMessage();
const { options, loadOptions } = useShelfOptions();

const personId = computed(() => route.params.person_id ?? null);
const pageLoading = ref(false);
const person = ref(null);
const titles = ref([]);
const providerTitles = ref([]);

const { dialogStates, openImportDialog } = useDialogManager(['import']);

// Both dialogs are wired by hand (see the template): no action of this page reopens from the URL.
const { clearRouteAction } = useRouteActionHandler({});

const label = (value, list) => getLabelFromValue(value, list ?? []) || value;

const creditText = (card) => (card.credits ?? []).map((credit) => credit.character_name || label(credit.role, options.value.credit_role)).join(' / ');

const initData = async () => {
    if (!personId.value) return;
    pageLoading.value = true;
    try {
        const result = await getShelfPersonById({ id: personId.value });
        if (result.status === StatusCodes.SUCCESS) {
            person.value = result.data.person;
            titles.value = result.data.titles ?? [];
            providerTitles.value = result.data.provider_titles ?? [];
        } else {
            message.error(result.message);
        }
    } catch (error) {
        message.error(error?.message || i18n.global.t('shelf.views.shelf_person_view.load_failed'));
    } finally {
        pageLoading.value = false;
    }
};

const openTitle = (card) => {
    const id = card?.title_id ?? card?.id;
    if (id && checkPermission('shelf_title:view')) router.push({ path: `/shelf_title_detail/${id}` });
};

// Key of the provider card being added (the same-name decision dialog finishes it later).
const pendingKey = ref(null);

/** Replaces the provider card by the library card in place: no reload of the whole page. */
const applyImported = (data, key) => {
    const card = data?.card;
    if (!card) return;
    providerTitles.value = providerTitles.value.map((item) => (item.key === key ? { ...item, ...card, key, title_id: card.id, in_library: true } : item));
};

const handleImported = (data) => applyImported(data, pendingKey.value);

const { importCard: importProviderCard } = useShelfImport({
    onImported: (data, card) => applyImported(data, card.key),
    onDecision: (data) => {
        openImportDialog(data);
    },
});

const importCard = (card, status) => {
    pendingKey.value = card.key;

    return importProviderCard(card, status);
};

const handleImport = (card, status) => importCard(card, status);

const { previewDialogRef, previewDialog, openPreview, importPreview } = useShelfTitlePreview({ openTitle: (id) => openTitle({ id }), importCard });

// Another work not in the library opens a preview of the provider's data; nothing is saved until it is added.
const handleOpenProvider = (card) => {
    if (card.title_id) openTitle(card);
    else openPreview(card);
};

watch(personId, initData);

loadOptions();
initData();
</script>

<style lang="scss" scoped>
.shelf_person {
    padding: 16px;
    // The layout does not scroll the page; it scrolls itself (as the other report pages do).
    height: calc(100vh - 110px);
    overflow-y: auto;
    box-sizing: border-box;
}

.shelf_person_header {
    display: flex;
    align-items: center;
    gap: 18px;
    margin-bottom: 18px;

    h2 {
        margin: 0;
    }
}

.shelf_person_meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 6px;
}

.shelf_person_muted {
    font-size: 12px;
    color: #888;
}

.shelf_person_heading {
    margin-top: 24px;
}
</style>
