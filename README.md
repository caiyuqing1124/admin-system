# Patent Management System (MVP)

This is a dependency-free MVP (pure HTML/CSS/JS). Data is stored in your browser via `localStorage`.

## Run

1. Open `index.html` in a modern browser (Chrome / Safari / Firefox).
2. Click `New Patent` to create records.
3. Use search + filters to find records.
4. Use `Export` / `Import` for backup/restore (JSON).

## Data model (local)

Each patent contains:
- `id`
- `title`
- `status`
- `applicationNo`
- `jurisdiction`
- `assignee`
- `inventors` (array)
- `filingDate` (YYYY-MM-DD, string)
- `priorityDate` (YYYY-MM-DD, string)
- `notes`
- `createdAt`, `updatedAt`

## Next steps (if you want a fuller system)

Common additions:
- Deadline tracking + reminders
- Document upload (PDF/DOC) and attachment links
- Multi-user + roles and audit log
- Server backend + real database

