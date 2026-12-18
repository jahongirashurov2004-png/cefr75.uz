-- CEFR75.uz — Migration 5: reference data
-- 1. The official Multilevel format as a blueprint (Stage 1 spec, Part A3–A6).
-- 2. Estimated raw → 0–75 conversion tables, version 1 (Stage 1 spec, A9).
--    All are ESTIMATES and are editable by a platform admin.

insert into public.exam_blueprints (code, version, name, is_active, definition) values
('multilevel_en', 1, 'English Multilevel (UZBMB format, verified 18 Dec 2026)', true, $json$
{
  "sections": [
    {
      "skill": "listening", "minutes": 45, "transfer_minutes": 10, "play_count": 2,
      "parts": [
        {"code": "L1", "questions": [1, 8],   "task_type": "choose_reply",         "options": "A-C"},
        {"code": "L2", "questions": [9, 14],  "task_type": "gap_fill_open",        "word_limit": "ONE WORD and/or A NUMBER"},
        {"code": "L3", "questions": [15, 18], "task_type": "matching_with_extras", "options": "A-F", "extra_options": 2},
        {"code": "L4", "questions": [19, 23], "task_type": "map_labelling",        "options": "A-H", "extra_options": 3},
        {"code": "L5", "questions": [24, 29], "task_type": "mcq",                  "options": "A-C", "extracts": 3},
        {"code": "L6", "questions": [30, 35], "task_type": "gap_fill_open",        "word_limit": "ONE WORD"}
      ]
    },
    {
      "skill": "reading", "minutes": 60, "transfer_minutes": 0,
      "parts": [
        {"code": "R1", "questions": [1, 6],   "task_type": "gap_fill_open", "word_limit": "ONE WORD", "rule": "word appears elsewhere in the text"},
        {"code": "R2", "questions": [7, 14],  "task_type": "matching_with_extras", "options": "A-J", "extra_options": 2},
        {"code": "R3", "questions": [15, 20], "task_type": "matching_with_extras", "options": "A-H", "extra_options": 2, "variant": "headings"},
        {"code": "R4", "questions": [21, 29], "task_types": [{"questions": [21, 24], "task_type": "mcq", "options": "A-D"},
                                                             {"questions": [25, 29], "task_type": "tfni"}]},
        {"code": "R5", "questions": [30, 35], "task_types": [{"questions": [30, 33], "task_type": "gap_fill_open", "word_limit": "ONE WORD and/or A NUMBER"},
                                                             {"questions": [34, 35], "task_type": "mcq", "options": "A-D"}]}
      ]
    },
    {
      "skill": "writing", "minutes": 60,
      "parts": [
        {"code": "W1.1", "words": [null, 50],  "approx_words": 50, "register": "informal", "max_mark": 5, "target": "B1"},
        {"code": "W1.2", "words": [120, 150], "register": "formal",   "max_mark": 5, "target": "B2"},
        {"code": "W2",   "words": [180, 200], "register": "neutral",  "max_mark": 6, "target": "C1"}
      ],
      "raw_max": 16
    },
    {
      "skill": "speaking", "minutes": 15,
      "parts": [
        {"code": "S1.1", "questions": 3, "prep_seconds": 0,  "speak_seconds": [30, 30, 30], "max_mark": 5, "target": "A2"},
        {"code": "S1.2", "questions": 3, "prep_seconds": 0,  "speak_seconds": [45, 30, 30], "max_mark": 5, "target": "B1", "pictures": 2},
        {"code": "S2",   "questions": 3, "prep_seconds": 60, "speak_seconds": [120],        "max_mark": 5, "target": "B2", "pictures": 1},
        {"code": "S3",   "questions": 1, "prep_seconds": 60, "speak_seconds": [120],        "max_mark": 6, "target": "C1", "for_against": true}
      ],
      "raw_max": 21
    }
  ],
  "levels": [
    {"level": "C1", "min": 65, "max": 75},
    {"level": "B2", "min": 51, "max": 64},
    {"level": "B1", "min": 38, "max": 50},
    {"level": "below_B1", "min": 0, "max": 37}
  ],
  "result_label": "CEFR75.uz practice estimate, not an official result"
}
$json$::jsonb);

-- Conversion tables v1: piecewise-linear through known anchors.
insert into public.score_conversion_tables (skill, version, is_active, points, note) values
('listening', 1, true, '[[0,0],[10,38],[18,51],[28,65],[35,75]]',
 'Estimate. Anchors from the UZBMB correct-answer guide (10/18/28 correct ≈ B1/B2/C1 thresholds).'),
('reading',   1, true, '[[0,0],[10,38],[18,51],[28,65],[35,75]]',
 'Estimate. Anchors from the UZBMB correct-answer guide (10/18/28 correct ≈ B1/B2/C1 thresholds).'),
('writing',   1, true, '[[0,0],[8,47],[12,61],[16,75]]',
 'Estimate. Official anchors 8→47 and 12→61 from the UZBMB new-format writing sample.'),
('speaking',  1, true, '[[0,0],[10.5,47],[15.75,61],[21,75]]',
 'Estimate. Writing anchors scaled from 16 to 21 raw points. To be calibrated with real results.');

-- Free plan only for now; paid plan prices will be set by the owner (spec B10).
insert into public.plans (code, name, audience, price_uzs, period_days, features, ai_limits) values
('free', '{"uz":"Bepul","ru":"Бесплатно","en":"Free"}', 'student', 0, null,
 '{"placement_test": true, "mini_tests": 2, "grammar_preview": true}', '{"writing_checks_per_month": 0, "speaking_checks_per_month": 0}');
