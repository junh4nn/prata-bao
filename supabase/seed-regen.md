# Updating Seed Data

`supabase/seed.sql` is the source of truth for static reference data (`items`, `quiz_questions`). Changes flow one way: edit the file, then apply it to local, staging and prod, in that order.

- Do not edit these tables in the dashboard's Table Editor, or the database will drift from the file.
- Do not regenerate the file with `supabase db dump`, which would overwrite its structure and upserts.
- Live player data (`profiles`, `inventory`) and all `auth.*`/`storage.*` data must never appear in this file.

## Editing the file

**Never swap or reuse an item's `id`.** Two things depend on it:

- **Unity** looks up each item's picture and scientific name by `id`, so it must match the `id` on that item's `ItemDefinition` asset.
- **Player inventories** store only the `id`, so giving it to a different item changes what players already own.

Ids are permanent labels, so they do not need to follow rarity order.

- **Change a row:** edit its values and keep its `id`.
- **Add a row:** give it the next unused `id`, then update that table's `setval` at the end of the file to the new highest id.
- **Remove a row:** delete it from the file, then run a one-off `DELETE` on each database. Upserts add and update rows but never delete them. Deleting an item that players own is blocked by the foreign key from `inventory`.
- **Add or remove a column:** write a migration, then update both the `INSERT` column list and the `ON CONFLICT ... DO UPDATE SET` list.

Every `INSERT` must stay an upsert (`ON CONFLICT (id) DO UPDATE`), so the file can be re-run safely against a database that already has rows.

## Applying it

**Local** (wipes the local database, then runs all migrations followed by the seed):

    supabase db reset

**Staging, then prod:**

1. Push any new migrations. Check which project is linked first, because `db push` goes to whichever one that is:

       supabase link --project-ref <ref>
       supabase db push --linked

2. Paste the whole of `seed.sql` into that project's SQL Editor and run it.

Do not use `supabase db push --include-seed` for updates. Once a seed file has been applied that way, later edits only update its recorded hash and the SQL is not run (checked in CLI v2.109.1).
