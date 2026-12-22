"""Shared helpers for the Reading content generators."""
import json, os
E = lambda en, uz, ru: {"en": en, "uz": uz, "ru": ru}
INS = {
 "R1": "Read the text. Fill in each gap with ONE word. You must use a word which is somewhere in the rest of the text.",
 "R2": "Read the texts 7–14 and the statements A–J. Decide which text matches the situation described in the statements. Each statement can be used ONCE only. There are TWO extra statements which you do not need to use.",
 "R3": "Read the text and choose the correct heading for each paragraph from the list of headings below. There are more headings than paragraphs, so you will not use all of them. You cannot use any heading more than once.",
 "R4": "Read the following text for questions 21–29.",
 "R5": "Read the following text for questions 30–35.",
}
R4_SECTIONS = [{"from": 21, "to": 24, "instructions": "For questions 21–24, choose the correct answer A, B, C or D."}, {"from": 25, "to": 29, "instructions": "For questions 25–29, decide if the following statements agree with the information given in the text."}]
R5_SECTIONS = [{"from": 30, "to": 33, "instructions": "For questions 30–33, fill in the missing information in the numbered spaces. Write no more than ONE WORD and/or A NUMBER for each question."}, {"from": 34, "to": 35, "instructions": "For questions 34–35, choose the correct answer A, B, C or D."}]
def opts(*xs): return [{"key": "ABCDEFGHIJ"[i], "text": t} for i, t in enumerate(xs)]


def write(name, note, purpose, groups):
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    out = {"_note": note, "purpose": purpose, "groups": groups}
    path = os.path.join(root, "content/reading", name)
    json.dump(out, open(path, "w"), ensure_ascii=False, indent=1)
    from hints import apply  # practice sets get their hints back after regeneration
    apply(path)
    print(name, sum(len(g["items"]) for g in groups), "questions")

def _h(d, h):
    if h:
        d["hint"] = {"en": h[0], "uz": h[1], "ru": h[2]}
    return d

def mq(n, correct, stem, options, why, h=None):
    return _h({"number": n, "task_type": "mcq", "correct": correct, "stem": stem, "options": opts(*options), "explanation": why}, h)
def tf(n, correct, stem, why, h=None):
    return _h({"number": n, "task_type": "tfni", "correct": correct, "stem": stem, "explanation": why}, h)
def gap(n, accepted, why, rule="ONE WORD", stem=None, h=None):
    d = {"number": n, "task_type": "gap_fill_open", "accepted": accepted, "rule": rule, "explanation": why}
    if stem: d["stem"] = stem
    return _h(d, h)
def match(n, correct, stem, why, h=None):
    return _h({"number": n, "task_type": "matching_with_extras", "correct": correct, "stem": stem, "explanation": why}, h)
