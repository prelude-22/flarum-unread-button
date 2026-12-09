import app from 'flarum/forum/app';
import { extend as patch } from 'flarum/common/extend';
import IndexPage from 'flarum/forum/components/IndexPage';

// Flarum 2 requires each frontend bundle to export this symbol.
export const extend = [];

const PAGE_SIZE = 50;
const REFRESH_MS = 120000;
const currentSort = () => app.search.state.params().sort || 'latest';
const unreadRoute = () => app.route('index', { 'filter[unread]': '1', sort: currentSort() });
const allDiscussionsRoute = () => app.route('index', { sort: currentSort() });
const isUnreadIndex = () => (app.search.state.params().filter || {}).unread === '1';

function discussionUnreadCount(attributes) {
  const lastPostNumber = Number(attributes.lastPostNumber) || 0;
  const lastReadPostNumber = Number(attributes.lastReadPostNumber) || 0;
  const commentCount = Number(attributes.commentCount) || 0;
  return Math.min(Math.max(0, lastPostNumber - lastReadPostNumber), commentCount);
}

function countUnreadPosts() {
  // One request (latest PAGE_SIZE unread discussions), at most every REFRESH_MS, never in parallel.
  // Paging through every unread discussion cost hundreds of API calls per visit on large forums.
  if (!app.session.user) return;
  const now = Date.now();
  if (app.cache.epimUnreadBusy || (app.cache.epimUnreadAt && now - app.cache.epimUnreadAt < REFRESH_MS)) return;
  app.cache.epimUnreadBusy = true;
  return app.request({ method: 'GET', url: `${app.forum.attribute('apiUrl')}/discussions?filter[unread]=1&sort=-lastPostedAt&page[limit]=${PAGE_SIZE}` })
    .then((response) => {
      const discussions = response.data || [];
      app.cache.epimUnreadPostCount = discussions.reduce((total, discussion) => total + discussionUnreadCount(discussion.attributes), 0);
      app.cache.epimUnreadMore = discussions.length === PAGE_SIZE;
      app.cache.epimUnreadAt = Date.now();
      m.redraw();
    })
    .catch(() => {})
    .finally(() => { app.cache.epimUnreadBusy = false; });
}

app.initializers.add('prelude-22-flarum-unread-button', () => {
  patch(IndexPage.prototype, 'oninit', () => {
    if (!isUnreadIndex() && app.search.state.params().q === 'is:unread') app.search.state.clear();
    countUnreadPosts();
  });
  patch(IndexPage.prototype, 'viewItems', (items) => {
    if (!app.session.user) return;
    const count = app.cache.epimUnreadPostCount || 0;
    items.add('prelude-22-flarum-unread-button', m('a.Button', {
      href: isUnreadIndex() ? allDiscussionsRoute() : unreadRoute(),
      className: isUnreadIndex() ? 'active' : '',
      onclick(event) {
        event.preventDefault();
        const destination = isUnreadIndex() ? allDiscussionsRoute() : unreadRoute();
        app.search.state.clear();
        m.route.set(destination);
      },
    }, count ? `Unread (${count}${app.cache.epimUnreadMore ? '+' : ''})` : 'Unread'), -10);
  });
});