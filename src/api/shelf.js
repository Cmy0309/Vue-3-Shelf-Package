import { sendRequest, sendRequestWithFile } from '@plugin-platform/core-ui';

export async function getShelfRecordList(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfRecordList', data);
}

export async function getShelfRecordListMetadata(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfRecordListMetadata', data);
}

export async function getShelfHomeSummary(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfHomeSummary', data);
}

export async function saveShelfUserTitle(data = {}) {
    return await sendRequest('post', 'v1/shelf/saveShelfUserTitle', data);
}

export async function markShelfTitleWatched(data = {}) {
    return await sendRequest('post', 'v1/shelf/markShelfTitleWatched', data);
}

export async function plusOneShelfRun(data = {}) {
    return await sendRequest('post', 'v1/shelf/plusOneShelfRun', data);
}

export async function startShelfRun(data = {}) {
    return await sendRequest('post', 'v1/shelf/startShelfRun', data);
}

export async function setShelfCurrentRun(data = {}) {
    return await sendRequest('post', 'v1/shelf/setShelfCurrentRun', data);
}

export async function updateShelfRun(data = {}) {
    return await sendRequest('put', 'v1/shelf/updateShelfRun', data);
}

export async function toggleShelfUnit(data = {}) {
    return await sendRequest('post', 'v1/shelf/toggleShelfUnit', data);
}

export async function markShelfUnitsUpTo(data = {}) {
    return await sendRequest('post', 'v1/shelf/markShelfUnitsUpTo', data);
}

export async function saveShelfUnitPosition(data = {}) {
    return await sendRequest('post', 'v1/shelf/saveShelfUnitPosition', data);
}

export async function removeShelfUserTitle(data = {}) {
    return await sendRequest('delete', 'v1/shelf/removeShelfUserTitle', data);
}

export async function deleteShelfRun(data = {}) {
    return await sendRequest('delete', 'v1/shelf/deleteShelfRun', data);
}

export async function getShelfDiscoverList(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfDiscoverList', data);
}

export async function searchShelfProviders(data = {}) {
    return await sendRequest('get', 'v1/shelf/searchShelfProviders', data);
}

export async function getShelfProviderList(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfProviderList', data);
}

export async function getShelfCalendar(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfCalendar', data);
}

export async function previewShelfTitle(data = {}) {
    return await sendRequest('post', 'v1/shelf/previewShelfTitle', data);
}

// @standard-exception api.fileTransfer: imports a provider title by its refs (JSON: refs, status, decision), no file is sent
export async function importShelfTitle(data = {}) {
    return await sendRequest('post', 'v1/shelf/importShelfTitle', data);
}

export async function batchMarkShelfTitles(data = {}) {
    return await sendRequest('post', 'v1/shelf/batchMarkShelfTitles', data);
}

export async function getShelfTitleList(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfTitleList', data);
}

export async function getShelfTitleListMetadata(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfTitleListMetadata', data);
}

export async function getShelfTitleOptions(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfTitleOptions', data);
}

export async function getShelfTitleById(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfTitleById', data);
}

export async function getShelfTitleFrontendConfig(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfTitleFrontendConfig', data);
}

export async function createShelfTitle(data = {}) {
    return await sendRequest('post', 'v1/shelf/createShelfTitle', data);
}

export async function getEditShelfTitleById(data = {}) {
    return await sendRequest('get', 'v1/shelf/getEditShelfTitleById', data);
}

export async function editShelfTitle(data = {}) {
    return await sendRequest('put', 'v1/shelf/editShelfTitle', data);
}

export async function saveShelfSeason(data = {}) {
    return await sendRequest('post', 'v1/shelf/saveShelfSeason', data);
}

export async function deleteShelfSeason(data = {}) {
    return await sendRequest('delete', 'v1/shelf/deleteShelfSeason', data);
}

export async function setShelfReleasedUpTo(data = {}) {
    return await sendRequest('post', 'v1/shelf/setShelfReleasedUpTo', data);
}

export async function deleteShelfTitle(data = {}) {
    return await sendRequest('delete', 'v1/shelf/deleteShelfTitle', data);
}

export async function syncShelfTitle(data = {}) {
    return await sendRequest('post', 'v1/shelf/syncShelfTitle', data);
}

export async function setShelfPrimaryProvider(data = {}) {
    return await sendRequest('post', 'v1/shelf/setShelfPrimaryProvider', data);
}

export async function mergeShelfTitles(data = {}) {
    return await sendRequest('post', 'v1/shelf/mergeShelfTitles', data);
}

export async function getShelfPersonById(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfPersonById', data);
}

export async function editShelfPerson(data = {}) {
    return await sendRequest('put', 'v1/shelf/editShelfPerson', data);
}

export async function getShelfReleaseReportList(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfReleaseReportList', data);
}

export async function getShelfReleaseReportListMetadata(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfReleaseReportListMetadata', data);
}

export async function createShelfReleaseReport(data = {}) {
    return await sendRequest('post', 'v1/shelf/createShelfReleaseReport', data);
}

export async function handleShelfReleaseReport(data = {}) {
    return await sendRequest('post', 'v1/shelf/handleShelfReleaseReport', data);
}

export async function getShelfValueMapList(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfValueMapList', data);
}

export async function getShelfValueMapListMetadata(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfValueMapListMetadata', data);
}

export async function editShelfValueMap(data = {}) {
    return await sendRequest('put', 'v1/shelf/editShelfValueMap', data);
}

export async function getShelfSyncRunList(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfSyncRunList', data);
}

export async function getShelfSyncRunListMetadata(data = {}) {
    return await sendRequest('get', 'v1/shelf/getShelfSyncRunListMetadata', data);
}

export async function uploadShelfTitleImage(data = {}) {
    return await sendRequestWithFile('post', 'v1/shelf/uploadShelfTitleImage', data);
}

export async function uploadShelfPersonImage(data = {}) {
    return await sendRequestWithFile('post', 'v1/shelf/uploadShelfPersonImage', data);
}
