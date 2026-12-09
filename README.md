# Flarum Unread Button

A small Flarum 2 extension that adds an **Unread** button next to the discussion sort control. For signed-in users, it:

- works as a toggle: it adds or removes Flarum's native unread filter and preserves the currently selected discussion sort;
- shows the unread-post count for the 50 most recently active unread discussions (`Unread (N+)` when there are more);
- never writes `is:unread` into global search;
- stays hidden for guests.

The count follows Flarum's own `Discussion.unreadCount()` calculation: `min(max(lastPostNumber - lastReadPostNumber, 0), commentCount)`. It costs one API request, made at most every 2 minutes and never in parallel. Earlier versions paged through every unread discussion, which meant hundreds of API requests per page view for long-time members of large forums.

## Compatibility

- Flarum `2.0.0`
- PHP version required by Flarum 2

## Installation

Install directly from GitHub:

```bash
composer require prelude-22/flarum-unread-button:dev-main
php flarum cache:clear
```

Then enable **Unread Button** in the Flarum admin extension list.

## Development

The repository includes the ready-built `js/dist/forum.js`, so Node.js is not required on a production forum server.

To rebuild frontend assets locally:

```bash
cd js
npm install
npm run build
```

## License

MIT. See [LICENSE](LICENSE).