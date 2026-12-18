-- CEFR75.uz — Migration 8: column-level protection for practice content
-- Students may read questions, but NOT the listening transcript or the answer explanations
-- before submitting. Those are delivered by the server after marking.
-- (Row-Level Security filters rows; column privileges filter columns.)

revoke select on public.item_groups from authenticated;
grant select (id, skill, exam_part, level, title, instructions, stimulus, audio_asset_id, image_asset_id,
              play_count, extra_options_count, source_label, status, author_id, organisation_id,
              created_at, updated_at)
  on public.item_groups to authenticated;

revoke select on public.items from authenticated;
grant select (id, group_id, number, task_type, level, difficulty, stem, options, tags, created_at)
  on public.items to authenticated;
