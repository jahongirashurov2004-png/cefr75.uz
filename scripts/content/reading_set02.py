#!/usr/bin/env python3
"""Reading practice set 02 (CEFR75.uz original). Writes content/reading/r1-r5-set-02.json."""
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

groups = []
# ------------------------------------------------------------------ R1
groups.append({"slug": "r1-why-we-yawn", "exam_part": "R1", "level": "B1", "title": "Why do we yawn?", "instructions": {"en": INS["R1"]},
 "stimulus": {"title": "Why do we yawn?", "passage":
 "Everybody yawns. Babies yawn before they are even born, and many animals yawn too, from cats and dogs to fish and birds. Scientists still do not fully agree about why we do it, but today many of them focus on the brain, not on the lungs.\n\n"
 "For a long time people believed that we yawn because our body needs more (1) ________. The idea was simple: when we are tired, we breathe slowly, so we open our mouths wide to take in extra air. However, experiments have shown that people who breathe air with extra oxygen do not yawn less.\n\n"
 "Many researchers now think that yawning helps to cool the (2) ________. When we yawn, we take in a large amount of cool air, and the blood that goes to the brain becomes a little cooler. A cool brain works better, so a yawn may help us to stay awake and to (3) ________ on what we are doing.\n\n"
 "Another interesting fact is that yawning is catching. If you see someone yawn, or even read about it, you will probably (4) ________ too. You may be doing it right now! People yawn more when they see a friend or a family member yawn than when they see a (5) ________ do it. Even dogs catch yawns from their owners, but rarely from a stranger. For this reason, some scientists believe that catching a yawn is connected with feeling close to other people.\n\n"
 "So the next time you yawn in a lesson, you can tell your teacher that you are not bored: your brain is simply trying to stay cool and (6) ________."},
 "items": [
  {"number": 1, "task_type": "gap_fill_open", "accepted": ["oxygen"], "rule": "ONE WORD", "explanation": E("The old idea was about breathing: experiments tested people who breathe air 'with extra oxygen'.", "Eski fikr nafas olish haqida edi: tajribalarda 'qo‘shimcha oxygen bor' havo bilan nafas olgan odamlar tekshirilgan.", "Старая идея касалась дыхания: в опытах проверяли людей, дышавших воздухом «с дополнительным oxygen».")},
  {"number": 2, "task_type": "gap_fill_open", "accepted": ["brain"], "rule": "ONE WORD", "explanation": E("The next sentences say the blood going to the brain becomes cooler and 'a cool brain works better'.", "Keyingi gaplarda miyaga boradigan qon sovishi va 'sovuq brain yaxshiroq ishlashi' aytilgan.", "Далее сказано, что кровь, идущая к мозгу, охлаждается, и «холодный brain работает лучше».")},
  {"number": 3, "task_type": "gap_fill_open", "accepted": ["focus"], "rule": "ONE WORD", "explanation": E("We need a verb that goes with 'on': 'focus on'. Paragraph 1 uses it: scientists 'focus on the brain'.", "'on' bilan keladigan fe’l kerak: focus on. 1-xatboshida: olimlar 'focus on the brain'.", "Нужен глагол с «on»: focus on. В 1-м абзаце: учёные «focus on the brain».")},
  {"number": 4, "task_type": "gap_fill_open", "accepted": ["yawn"], "rule": "ONE WORD", "explanation": E("Yawning is catching: if you see someone yawn, you will probably yawn too.", "Esnash yuqumli: kimdir esnaganini ko‘rsangiz, siz ham yawn qilasiz.", "Зевота заразна: увидев, как кто-то зевает, вы тоже, скорее всего, yawn.")},
  {"number": 5, "task_type": "gap_fill_open", "accepted": ["stranger"], "rule": "ONE WORD", "explanation": E("The contrast is a friend or family member vs someone we don't know. The next sentence uses the word: 'rarely from a stranger'.", "Do‘st yoki oila a’zosi va notanish odam o‘rtasidagi qarama-qarshilik. Keyingi gapda: 'rarely from a stranger'.", "Противопоставление: друг или родственник и незнакомец. В следующем предложении: «rarely from a stranger».")},
  {"number": 6, "task_type": "gap_fill_open", "accepted": ["awake"], "rule": "ONE WORD", "explanation": E("Paragraph 3 says a yawn may help us 'to stay awake'.", "3-xatboshida esnash 'stay awake' ga yordam berishi aytilgan.", "В 3-м абзаце: зевок помогает «stay awake».")},
 ]})

# ------------------------------------------------------------------ R2
texts = [
 ("Café Assistant", "Our busy café near the university needs friendly students to serve coffee and cakes on Saturdays and Sundays from 9 to 3. No experience needed – we train you on your first day. Free lunch on every shift."),
 ("Maths Helper", "Good at maths? Help primary-school children with their homework in our learning centre on Saturday mornings. You must be at least 17 and have a certificate from school showing top marks in maths."),
 ("Market Stall", "Sell fresh fruit with our family at the Sunday market. The work starts very early – at 5 am – but finishes at noon, so you have the rest of the day free. Pay is in cash at the end of each day."),
 ("Football Coach", "Our children's football club is looking for a young assistant coach for Saturday afternoon training. You should play football yourself. We pay for a coaching course, and after it you receive an official certificate."),
 ("Social Media Helper", "A small online clothes shop needs someone to take photos of products and post them on Instagram. Work from home, any time you like at the weekend, about six hours in total."),
 ("Museum Guide", "The city history museum needs volunteers to show visitors around on Sundays. Guides must speak good English or Russian. The job is unpaid, but you get free entry to all museum events and a reference letter."),
 ("Dog Walker", "Busy families in our neighbourhood need someone to walk their dogs on Saturday and Sunday mornings. Each walk takes an hour. You must love animals and be ready to go out in any weather."),
 ("Event Staff", "We organise weddings and birthday parties and need extra staff for Saturday evenings. Jobs include setting tables and helping guests. Smart clothes are provided. Work often finishes after midnight."),
]
statements = opts(
 "You want to work with animals outside.",                                  # A -> 13
 "You want to earn money without leaving your house.",                      # B -> 11
 "You want a job where you are given a qualification after training.",      # C -> 10
 "You want to use your foreign languages, even if you are not paid.",        # D -> 12
 "You want a job with free food.",                                           # E -> 7
 "You want to finish work by midday so you can relax in the afternoon.",     # F -> 9
 "You don't mind working late at night.",                                    # G -> 14
 "You are very good at a school subject and want to teach children.",        # H -> 8
 "You want a job that lasts for the whole summer holiday.",                  # I (extra)
 "You want to work with computers in an office.",                            # J (extra)
)
answers = ["E", "H", "F", "C", "B", "D", "A", "G"]
why = [
 E("The café gives 'free lunch on every shift'.", "Kafe 'har smenada bepul tushlik' beradi.", "Кафе даёт «бесплатный обед в каждую смену»."),
 E("You need top marks in maths and you help primary-school children.", "Matematikadan a’lo baho kerak va boshlang‘ich sinf bolalariga yordam berasiz.", "Нужны отличные оценки по математике, вы помогаете младшим школьникам."),
 E("Work starts at 5 am but 'finishes at noon, so you have the rest of the day free'.", "Ish soat 5 da boshlanadi, lekin 'tushda tugaydi, kunning qolgan qismi bo‘sh'.", "Работа с 5 утра, но «заканчивается в полдень, остаток дня свободен»."),
 E("They pay for a coaching course and 'you receive an official certificate'.", "Murabbiylik kursi to‘lanadi va 'rasmiy sertifikat olasiz'.", "Оплачивают курс тренера, и «вы получаете официальный сертификат»."),
 E("'Work from home': taking photos and posting them online.", "'Uydan ishlash': fotosurat olish va internetga joylash.", "«Работа из дома»: фото товаров и публикации в сети."),
 E("Guides must speak English or Russian, and 'the job is unpaid'.", "Gidlar ingliz yoki rus tilida gapirishi kerak, 'ish haq to‘lanmaydi'.", "Гиды должны говорить по-английски или по-русски, «работа не оплачивается»."),
 E("Walking dogs outside 'in any weather' – you must love animals.", "Itlarni 'har qanday ob-havoda' sayr qildirish – hayvonlarni sevish kerak.", "Выгуливать собак «в любую погоду» – нужно любить животных."),
 E("'Work often finishes after midnight.'", "'Ish ko‘pincha yarim tundan keyin tugaydi.'", "«Работа часто заканчивается после полуночи»."),
]
groups.append({"slug": "r2-weekend-jobs", "exam_part": "R2", "level": "B1", "title": "Weekend jobs for students", "instructions": {"en": INS["R2"]},
 "stimulus": {"texts": [{"number": 7 + i, "title": t, "body": b} for i, (t, b) in enumerate(texts)], "optionsTitle": "Statements", "options": statements},
 "items": [{"number": 7 + i, "task_type": "matching_with_extras", "correct": answers[i], "stem": f"Text {7 + i}", "explanation": why[i]} for i in range(8)]})

# ------------------------------------------------------------------ R3
paras = [
 ("I", "Ten years ago, many people thought board games belonged in the past, together with cassette players and paper maps. Today, cafés where you can play them are opening in cities around the world, including Tashkent. Sales of new games have grown every year for more than a decade, and some games now sell millions of copies."),
 ("II", "Part of the reason is our tiredness with screens. After a day of looking at a laptop and a phone, many young adults want an activity that does not need a battery. Sitting round a table, touching real cards and pieces, feels different from tapping a screen, and players say it helps them to switch off."),
 ("III", "Board games are also a way to spend time with people face to face. In a game you have to talk, negotiate and sometimes argue – all with the person sitting opposite you. Several players told us that they have made new friends at games cafés, something that rarely happens when they play online."),
 ("IV", "Modern games are very different from the ones our grandparents played. Instead of simply throwing dice and moving forward, players build cities, trade goods or work together to stop a disease spreading. Many of them have beautiful artwork and complicated rules that take an hour to learn."),
 ("V", "Teachers have noticed the trend too. Some schools use games to practise maths, history or foreign languages, and research suggests that children who play strategy games regularly get better at planning and solving problems. 'They don't realise they are learning,' one teacher said."),
 ("VI", "Not everyone is convinced that the boom will last. Some shop owners worry that prices are rising too fast – a popular game can cost as much as a new pair of shoes – and that families will stop buying them. But for now, the tables in the games cafés are full every evening."),
]
headings = opts(
 "Learning without noticing",        # A -> V
 "A comeback nobody expected",       # B -> I
 "Simple rules for everyone",        # C (extra)
 "A break from technology",          # D -> II
 "Will it continue?",                # E -> VI
 "Real people, real conversations",  # F -> III
 "How the games have changed",       # G -> IV
 "The oldest game in the world",     # H (extra)
)
p_ans = ["B", "D", "F", "G", "A", "E"]
p_why = [
 E("Board games were thought to belong 'in the past', but now cafés are opening and sales are growing: an unexpected comeback.", "Stol o‘yinlari 'o‘tmishga tegishli' deb hisoblangan, endi esa kafelar ochilmoqda: kutilmagan qaytish.", "Настольные игры считали «делом прошлого», а теперь открываются кафе и растут продажи: неожиданное возвращение."),
 E("People are tired of screens and want an activity 'that does not need a battery'.", "Odamlar ekrandan charchagan va 'batareya kerak bo‘lmagan' mashg‘ulot xohlaydi.", "Люди устали от экранов и хотят занятие, «которому не нужна батарейка»."),
 E("Face to face: talking and arguing with the person opposite, making new friends.", "Yuzma-yuz: qarshingizdagi odam bilan gaplashish, yangi do‘stlar orttirish.", "Лицом к лицу: разговоры с человеком напротив, новые друзья."),
 E("Modern games are 'very different' from older ones: building cities, trading, complicated rules.", "Zamonaviy o‘yinlar eskilaridan 'juda farq qiladi': shahar qurish, savdo, murakkab qoidalar.", "Современные игры «сильно отличаются»: строительство городов, торговля, сложные правила."),
 E("Schools use games and children learn 'without realising' it.", "Maktablar o‘yinlardan foydalanadi, bolalar 'sezmasdan' o‘rganadi.", "Школы используют игры, дети учатся, «не замечая этого»."),
 E("'Not everyone is convinced that the boom will last.'", "'Bu shov-shuv davom etishiga hamma ham ishonmaydi.'", "«Не все уверены, что бум продлится»."),
]
groups.append({"slug": "r3-board-games-are-back", "exam_part": "R3", "level": "B2", "title": "Board games are back", "instructions": {"en": INS["R3"]},
 "stimulus": {"title": "Board games are back", "paragraphs": [{"label": l, "text": t} for l, t in paras], "optionsTitle": "List of headings", "options": headings},
 "items": [{"number": 15 + i, "task_type": "matching_with_extras", "correct": p_ans[i], "stem": f"Paragraph {paras[i][0]}", "explanation": p_why[i]} for i in range(6)]})

# ------------------------------------------------------------------ R4
r4 = ("When I finished university, I was offered two jobs: one in a famous school in the capital, and one in a small village school three hours away by bus. Everyone told me to choose the capital. I chose the village, mostly because the head teacher had written me a long, warm letter, while the other school had sent a short email.\n\n"
 "My first week was a shock. The school had forty pupils, four teachers and one computer, which only worked when it was not raining. I had prepared lessons with videos and online games; none of them were possible. On the third day I sat in the empty classroom after school and seriously thought about catching the next bus home.\n\n"
 "What changed my mind was a boy called Sardor. He was eleven and he had never spoken a word of English in class. One morning he brought me a notebook full of English words he had copied from the labels of products in his father's shop – 'washing powder', 'sunflower oil', 'best before'. He wanted to know what they meant. That notebook became our first textbook.\n\n"
 "Over the next months I learned to teach with what the village had. We wrote dialogues about buying bread, made posters from old newspapers and recorded songs on my phone. Parents started to come to the school on Fridays to watch the children perform short plays in English, and the head teacher began to call these afternoons 'our theatre'.\n\n"
 "I stayed for three years, longer than I had planned. When I finally moved to a school in the city, I took Sardor's notebook with me – he gave it to me on my last day. I still use it in my lessons when I want to show my students that a language is not something you find only in books: it is all around us, even on a bottle of oil.")
groups.append({"slug": "r4-first-year-village-school", "exam_part": "R4", "level": "B2", "title": "My first year in a village school", "instructions": {"en": INS["R4"]},
 "stimulus": {"title": "My first year in a village school", "passage": r4, "sections": R4_SECTIONS},
 "items": [
  {"number": 21, "task_type": "mcq", "correct": "C", "stem": "Why did the writer choose the village school?", "options": opts("It was closer to her family.", "Her friends advised her to go there.", "She liked the way the head teacher wrote to her.", "It offered a better salary."), "explanation": E("She chose it 'mostly because the head teacher had written me a long, warm letter'.", "U asosan 'direktor uzun, samimiy xat yozgani' uchun tanlagan.", "Она выбрала её «в основном потому, что директор написал длинное тёплое письмо».")},
  {"number": 22, "task_type": "mcq", "correct": "A", "stem": "During her first week, the writer", "options": opts("could not use the lessons she had prepared.", "had too many pupils in each class.", "missed the bus home several times.", "had problems with the other teachers."), "explanation": E("Her lessons used videos and online games and 'none of them were possible'.", "Darslari video va onlayn o‘yinlarga asoslangan edi va 'ularning hech biri imkonsiz edi'.", "Её уроки были с видео и онлайн-играми, и «ничего из этого не было возможно».")},
  {"number": 23, "task_type": "mcq", "correct": "D", "stem": "Sardor's notebook contained", "options": opts("his homework from previous years.", "dialogues he had written himself.", "words his teacher had given him.", "English words from products in a shop."), "explanation": E("He had copied words 'from the labels of products in his father's shop'.", "U so‘zlarni 'otasining do‘konidagi mahsulot yorliqlaridan' ko‘chirgan.", "Он переписал слова «с этикеток товаров в магазине отца».")},
  {"number": 24, "task_type": "mcq", "correct": "B", "stem": "What does the writer want to show her students today?", "options": opts("That old notebooks are better than textbooks.", "That English can be found in everyday life.", "That village schools are better than city schools.", "That pupils should work in shops."), "explanation": E("A language 'is all around us, even on a bottle of oil'.", "Til 'atrofimizda, hatto yog‘ shishasida ham bor'.", "Язык «повсюду, даже на бутылке масла».")},
  {"number": 25, "task_type": "tfni", "correct": "B", "stem": "Most people advised the writer to take the job in the village.", "explanation": E("False: 'Everyone told me to choose the capital.'", "Noto‘g‘ri: 'Hamma menga poytaxtni tanlashni aytdi.'", "Неверно: «Все советовали мне выбрать столицу».")},
  {"number": 26, "task_type": "tfni", "correct": "A", "stem": "The school's computer did not always work.", "explanation": E("True: it 'only worked when it was not raining'.", "To‘g‘ri: u 'faqat yomg‘ir yog‘maganda ishlardi'.", "Верно: он «работал, только когда не было дождя».")},
  {"number": 27, "task_type": "tfni", "correct": "C", "stem": "Sardor's father could speak English well.", "explanation": E("No information: the text only says his father had a shop.", "Ma’lumot yo‘q: matnda faqat otasining do‘koni borligi aytilgan.", "Нет информации: сказано только, что у отца был магазин.")},
  {"number": 28, "task_type": "tfni", "correct": "A", "stem": "Parents came to school to see their children act in English.", "explanation": E("True: parents came on Fridays 'to watch the children perform short plays in English'.", "To‘g‘ri: ota-onalar juma kunlari 'bolalarning ingliz tilidagi spektakllarini ko‘rish uchun' kelishgan.", "Верно: родители приходили по пятницам «смотреть, как дети играют короткие пьесы на английском».")},
  {"number": 29, "task_type": "tfni", "correct": "B", "stem": "The writer left the village after one year, as she had planned.", "explanation": E("False: she stayed 'for three years, longer than I had planned'.", "Noto‘g‘ri: u 'rejalashtirganimdan uzoqroq, uch yil' qoldi.", "Неверно: она осталась «на три года, дольше, чем планировала».")},
 ]})

# ------------------------------------------------------------------ R5
r5 = ("Most people have had the experience of hearing a few notes of an old song and suddenly remembering not only every word, but also where they were and how they felt the first time they heard it. Psychologists have long been interested in this phenomenon, and recent research suggests that the connection between music and memory is unusually strong and surprisingly durable.\n\n"
 "One reason appears to be that music activates many different areas of the brain at the same time. Listening to a familiar tune involves regions that process sound, movement, emotion and language, so a single song is stored in several places rather than one. When one of these routes is damaged, others may remain open. This may explain a striking observation from care homes: patients with advanced dementia, who are often unable to recognise their own relatives, can sometimes sing the songs of their youth from beginning to end.\n\n"
 "Emotion plays a central role. Events that make us feel strongly are remembered better than neutral ones, and music is one of the most reliable ways of producing emotion. Studies of so-called 'reminiscence bumps' show that the songs adults remember most vividly are usually those they heard between the ages of about 10 and 30, a period when people form their identity and experience many emotional 'firsts'.\n\n"
 "These findings have practical applications. Some hospitals now create personal playlists for elderly patients, which nurses report can reduce anxiety and make patients more willing to communicate. In education, setting information to a melody – the way children learn the alphabet – can help learners remember lists of facts, although researchers warn that it works better for memorising than for understanding.\n\n"
 "None of this means that music is a magic key to memory. The effects vary greatly from person to person, and a song that brings back happy memories for one listener may trigger painful ones for another. Nevertheless, the evidence suggests that the songs we love are more than entertainment: they are part of the way we remember who we are.")
groups.append({"slug": "r5-music-and-memory", "exam_part": "R5", "level": "C1", "title": "Music and memory", "instructions": {"en": INS["R5"]},
 "stimulus": {"title": "Music and memory", "passage": r5, "sections": R5_SECTIONS},
 "items": [
  {"number": 30, "task_type": "gap_fill_open", "accepted": ["areas", "regions"], "rule": "ONE WORD and/or A NUMBER", "stem": "A familiar song uses several different (30) ________ of the brain, so it is stored in more than one place.", "explanation": E("'Music activates many different areas of the brain' (also called 'regions').", "'Musiqa miyaning ko‘plab turli areas qismlarini faollashtiradi' (regions ham deyilgan).", "«Музыка активирует много разных areas мозга» (также regions).")},
  {"number": 31, "task_type": "gap_fill_open", "accepted": ["dementia"], "rule": "ONE WORD and/or A NUMBER", "stem": "Some people with serious (31) ________ can still sing songs from when they were young.", "explanation": E("'Patients with advanced dementia… can sometimes sing the songs of their youth'.", "'Og‘ir dementia bilan og‘rigan bemorlar… yoshlik qo‘shiqlarini kuylay olishadi'.", "«Пациенты с тяжёлой dementia… иногда могут петь песни своей юности».")},
  {"number": 32, "task_type": "gap_fill_open", "accepted": ["30", "thirty"], "rule": "ONE WORD and/or A NUMBER", "stem": "Adults remember best the songs they heard between the ages of about 10 and (32) ________.", "explanation": E("'Between the ages of about 10 and 30'.", "'Taxminan 10 va 30 yosh oralig‘ida'.", "«В возрасте примерно от 10 до 30 лет».")},
  {"number": 33, "task_type": "gap_fill_open", "accepted": ["anxiety"], "rule": "ONE WORD and/or A NUMBER", "stem": "Personal playlists can help elderly patients to feel less (33) ________.", "explanation": E("Nurses report playlists 'can reduce anxiety'.", "Hamshiralar pleylistlar 'anxiety ni kamaytirishi mumkin'ligini aytishadi.", "Медсёстры отмечают, что плейлисты «могут уменьшить anxiety».")},
  {"number": 34, "task_type": "mcq", "correct": "C", "stem": "What do researchers say about learning facts with a melody?", "options": opts("It is the best way to understand new ideas.", "It only works for young children.", "It helps memory more than understanding.", "It should replace normal teaching."), "explanation": E("It 'works better for memorising than for understanding'.", "U 'tushunishdan ko‘ra yodlash uchun yaxshiroq ishlaydi'.", "Это «лучше работает для запоминания, чем для понимания».")},
  {"number": 35, "task_type": "mcq", "correct": "B", "stem": "What is the writer's main purpose in the final paragraph?", "options": opts("to warn people not to listen to sad songs", "to give a balanced conclusion about music and memory", "to argue that music can cure memory problems", "to describe the writer's favourite songs"), "explanation": E("It admits limits ('not… a magic key', effects vary) but concludes songs are part of how we remember who we are: a balanced conclusion.", "Cheklovlarni tan oladi ('sehrli kalit emas'), lekin qo‘shiqlar xotiramizning bir qismi degan xulosaga keladi: muvozanatli xulosa.", "Признаёт ограничения («не волшебный ключ»), но заключает, что песни – часть нашей памяти: взвешенный вывод.")},
 ]})

out = {"_note": "CEFR75.uz original practice material. Reading set 02 (one set per official part R1–R5). Format: Stage 1 spec, A4.", "purpose": "practice", "groups": groups}
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
json.dump(out, open(os.path.join(root, "content/reading/r1-r5-set-02.json"), "w"), ensure_ascii=False, indent=1)
print("written", sum(len(g["items"]) for g in groups), "questions")
