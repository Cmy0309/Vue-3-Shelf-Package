import { bootShelfPlugin } from './bootPlugin';
import routes from './router/route';
import messages from './lang/en/shelf';

export default {
    id: '@plugin-platform/shelf-ui',
    version: '1.0.0',
    platformApi: '^1.0.0',
    boot: bootShelfPlugin,
    routes,
    messages: { en: messages },
};
