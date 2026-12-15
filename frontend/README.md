# RestroQR Frontend

## Setup
1. Open this folder in a terminal.
2. Run `npm install`.
3. Run `npm run dev`.
4. The frontend expects the Laravel API at `http://127.0.0.1:8000/api` (configured in `src/services/api.js`).

## Included UI updates
- Shared responsive admin layout with a consistent sidebar and top navigation.
- Sidebar navigation between Dashboard, Table Management, Menu Management, Orders, Analytics and Settings.
- Restyled menu category cards, food item cards, statistic cards and add/edit forms.
- Existing API endpoints and CRUD handlers are retained.

The Orders, Analytics, Settings and Dashboard navigation destinations are presentation placeholders; their backend screens are not implemented in this frontend yet.
