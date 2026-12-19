-- CEFR75.uz — Mock 1: Writing set 01 and Speaking set 01 (original practice material).
-- Media files live in public/media/speaking/set-01/. Safe to run twice.

-- ---------------------------------------------------------------- Writing set 01
insert into public.writing_sets (id, title, context, input_text, action_points, discussion_question, level, status)
values (
  'a1f0c001-0000-4000-8000-000000000001',
  'Mock 1 — English Club changes',
  'You are a member of the English Club at your city youth centre. You have received this email from the club organiser.',
  E'Dear members,\n\nNext month our English Club is moving from Saturday mornings to Wednesday evenings, because the centre is being repaired at weekends. We want the new meetings to be as useful as possible, so please tell us:\n\n• What do you think about the new time?\n• Which activities should we do more often?\n• Would you like us to invite a guest speaker? If so, who?\n\nBest wishes,\nMalika Karimova\nClub Organiser',
  array['your opinion of the new meeting time', 'activities to do more often', 'a guest speaker to invite'],
  E'You are taking part in an online discussion on a learning website. The topic is:\n\n“Young people today learn more from the internet than from school.”\n\nWrite your post. Give your opinion and support it with reasons and examples.',
  'B2', 'published')
on conflict (id) do nothing;

insert into public.writing_tasks (id, set_id, part, instructions, min_words, max_words, register, max_mark) values
('a1f0c001-0000-4000-8000-000000000011', 'a1f0c001-0000-4000-8000-000000000001', '1.1',
 'Write an email to your friend, who is also a member of the club. Tell your friend how you feel about the changes and what you are going to suggest to the organiser.', 50, 50, 'informal', 5),
('a1f0c001-0000-4000-8000-000000000012', 'a1f0c001-0000-4000-8000-000000000001', '1.2',
 'Write an email to the club organiser. Answer all three of her questions and give reasons for your ideas.', 120, 150, 'formal', 5),
('a1f0c001-0000-4000-8000-000000000013', 'a1f0c001-0000-4000-8000-000000000001', '2',
 'Write your post for the online discussion. Give your opinion, with reasons and examples.', 180, 200, 'neutral', 6)
on conflict (id) do nothing;

-- ---------------------------------------------------------------- Speaking set 01 media
insert into public.media_assets (id, bucket, path, mime_type, source_label) values
('a1f0c002-0000-4000-8000-0000000000a1', 'public', '/media/speaking/set-01/q1.mp3', 'audio/mpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000a2', 'public', '/media/speaking/set-01/q2.mp3', 'audio/mpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000a3', 'public', '/media/speaking/set-01/q3.mp3', 'audio/mpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000a4', 'public', '/media/speaking/set-01/q4.mp3', 'audio/mpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000a5', 'public', '/media/speaking/set-01/q5.mp3', 'audio/mpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000a6', 'public', '/media/speaking/set-01/q6.mp3', 'audio/mpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000a7', 'public', '/media/speaking/set-01/part2.mp3', 'audio/mpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000a8', 'public', '/media/speaking/set-01/part3.mp3', 'audio/mpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000b1', 'public', '/media/speaking/set-01/bazaar.jpg', 'image/jpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000b2', 'public', '/media/speaking/set-01/supermarket.jpg', 'image/jpeg', 'CEFR75.uz original'),
('a1f0c002-0000-4000-8000-0000000000b3', 'public', '/media/speaking/set-01/online-study.jpg', 'image/jpeg', 'CEFR75.uz original')
on conflict (bucket, path) do nothing;

-- ---------------------------------------------------------------- Speaking set 01
insert into public.speaking_sets (id, title, topic, status)
values ('a1f0c002-0000-4000-8000-000000000001', 'Mock 1 — Daily life, shopping, learning, work', 'mixed', 'published')
on conflict (id) do nothing;

insert into public.speaking_tasks (id, set_id, part, questions, image_asset_ids, for_against, prep_seconds, max_mark) values
('a1f0c002-0000-4000-8000-000000000011', 'a1f0c002-0000-4000-8000-000000000001', '1.1',
 '{"items":[
   {"text":"Where do you usually study, and why?","audio_asset_id":"a1f0c002-0000-4000-8000-0000000000a1","speak_seconds":30},
   {"text":"What do you like doing at the weekend?","audio_asset_id":"a1f0c002-0000-4000-8000-0000000000a2","speak_seconds":30},
   {"text":"Tell me about a person in your family you spend a lot of time with.","audio_asset_id":"a1f0c002-0000-4000-8000-0000000000a3","speak_seconds":30}]}',
 '{}', null, 0, 5),
('a1f0c002-0000-4000-8000-000000000012', 'a1f0c002-0000-4000-8000-000000000001', '1.2',
 '{"items":[
   {"text":"Look at the two pictures. Describe them, and say how these two places are different.","audio_asset_id":"a1f0c002-0000-4000-8000-0000000000a4","speak_seconds":45},
   {"text":"Where do people in your family prefer to go shopping, and why?","audio_asset_id":"a1f0c002-0000-4000-8000-0000000000a5","speak_seconds":30},
   {"text":"Do you think small markets will disappear in the future? Why, or why not?","audio_asset_id":"a1f0c002-0000-4000-8000-0000000000a6","speak_seconds":30}]}',
 array['a1f0c002-0000-4000-8000-0000000000b1', 'a1f0c002-0000-4000-8000-0000000000b2']::uuid[], null, 0, 5),
('a1f0c002-0000-4000-8000-000000000013', 'a1f0c002-0000-4000-8000-000000000001', '2',
 '{"items":[
   {"text":"What are the advantages of learning online?"},
   {"text":"What problems can students have when they study at home?"},
   {"text":"Do you think online learning will replace classrooms in the future?"}],
   "total_seconds":120, "intro_audio_asset_id":"a1f0c002-0000-4000-8000-0000000000a7"}',
 array['a1f0c002-0000-4000-8000-0000000000b3']::uuid[], null, 60, 5),
('a1f0c002-0000-4000-8000-000000000014', 'a1f0c002-0000-4000-8000-000000000001', '3',
 '{"items":[{"text":"Talk about both sides of this statement and give your own opinion."}],
   "total_seconds":120, "intro_audio_asset_id":"a1f0c002-0000-4000-8000-0000000000a8"}',
 '{}',
 '{"statement":"Every young person should have a part-time job while they are still at school.",
   "for":["They earn their own money and learn its value","They get work experience and useful skills","They become more responsible and independent"],
   "against":["They have less time for homework and exams","They can become tired and stressed","School years are for learning, hobbies and friends"]}',
 60, 6)
on conflict (id) do nothing;

-- ---------------------------------------------------------------- Add them to Mock 1 (test)
update public.exam_forms
set composition = composition || '{"W":"a1f0c001-0000-4000-8000-000000000001","S":"a1f0c002-0000-4000-8000-000000000001"}'::jsonb
where title = 'Mock 1 (test)';
