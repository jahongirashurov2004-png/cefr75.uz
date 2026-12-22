#!/usr/bin/env python3
"""Reading practice set 05 (CEFR75.uz original). Writes content/reading/r1-r5-set-05.json."""
from reading_common import E, INS, R4_SECTIONS, R5_SECTIONS, opts, write, mq, tf, gap, match

groups = []
# ------------------------------------------------------------------ R1
groups.append({"slug": "r1-class-trip-khiva", "exam_part": "R1", "level": "B1", "title": "Our class trip to Khiva", "instructions": {"en": INS["R1"]},
 "stimulus": {"title": "Our class trip to Khiva", "passage":
 "Last May our class spent three days in Khiva with our history teacher, Mr Saidov. We travelled there by (1) ________, leaving Tashkent in the evening and arriving the next afternoon. Most of us had never slept on a train before, and nobody slept very much.\n\n"
 "The old town of Khiva, Itchan Kala, is surrounded by thick (2) ________ made of mud bricks. Mr Saidov told us that people have lived inside these walls for many centuries. Walking through the gate felt like walking into a museum, except that people still live and work there.\n\n"
 "On the second day we climbed the Islam Khoja minaret, the (3) ________ building in the old town. There are more than a hundred steps, and they are narrow and dark. From the top, the people in the square below looked tiny. My legs hurt for two days, but it was worth it – the minaret is the tallest thing you can see from anywhere in Itchan Kala.\n\n"
 "In the afternoon we visited a workshop where craftsmen carve wooden doors and columns. One of them let us (4) ________ a small piece of wood ourselves. Mine looked terrible, but he said it was a good start.\n\n"
 "In the evening we had dinner in a small (5) ________ near the west gate. The restaurant owner's son, who was our age, told us stories about the town that were not in any guidebook.\n\n"
 "On the train home, everyone was tired but happy. Mr Saidov asked us to (6) ________ a short report about the trip. I decided to write about the craftsmen, because I had never seen anyone work so patiently."},
 "items": [
  gap(1, ["train"], E("They travelled by train overnight. The paragraph says 'slept on a train'; the last paragraph says 'On the train home'.", "Ular tunda poyezdda – train da yo‘l yurishgan. Xatboshida 'slept on a train', oxirgisida 'On the train home'.", "Они ехали ночным поездом – train. В абзаце: «slept on a train», в последнем: «On the train home»."),
      h=("Paragraph 1: how did they travel? Read the next sentence about sleeping.", "1-xatboshi: ular qanday yo‘l yurishgan? Uxlash haqidagi keyingi gapni o‘qing.", "Абзац 1: на чём они ехали? Прочитайте следующее предложение о сне.")),
  gap(2, ["walls"], E("Itchan Kala is surrounded by thick walls. The next sentence: 'inside these walls'.", "Ichan qal’a qalin devorlar – walls bilan o‘ralgan. Keyingi gap: 'inside these walls'.", "Ичан-Кала окружена толстыми стенами – walls. Следующее предложение: «inside these walls»."),
      h=("Paragraph 2: what is the old town surrounded by? You need a plural noun – the next sentence uses it.", "2-xatboshi: eski shahar nima bilan o‘ralgan? Ko‘plikdagi ot kerak – keyingi gapda ishlatilgan.", "Абзац 2: чем окружён старый город? Нужно существительное во множественном числе – оно есть в следующем предложении.")),
  gap(3, ["tallest"], E("A superlative is needed: 'the tallest building'. The end of the paragraph: 'the tallest thing you can see'.", "Orttirma daraja kerak: 'the tallest building'. Xatboshi oxirida: 'the tallest thing you can see'.", "Нужна превосходная степень: «the tallest building». В конце абзаца: «the tallest thing you can see»."),
      h=("Paragraph 3: after 'the' you need a superlative adjective about height. Read the last sentence of the paragraph.", "3-xatboshi: 'the' dan keyin balandlik haqidagi orttirma sifat kerak. Xatboshining oxirgi gapini o‘qing.", "Абзац 3: после «the» нужно прилагательное в превосходной степени о высоте. Прочитайте последнее предложение абзаца.")),
  gap(4, ["carve"], E("The craftsman let them carve wood. The previous sentence: 'craftsmen carve wooden doors'.", "Usta ularga yog‘och o‘yishga – carve ruxsat bergan. Oldingi gap: 'craftsmen carve wooden doors'.", "Мастер разрешил им вырезать по дереву – carve. Предыдущее предложение: «craftsmen carve wooden doors»."),
      h=("Paragraph 4: what do the craftsmen do with wood? You need the same verb as in the first sentence.", "4-xatboshi: ustalar yog‘och bilan nima qiladi? Birinchi gapdagi xuddi shu fe’l kerak.", "Абзац 4: что мастера делают с деревом? Нужен тот же глагол, что и в первом предложении.")),
  gap(5, ["restaurant"], E("They had dinner in a restaurant; the next sentence mentions 'The restaurant owner's son'.", "Ular restoranda – restaurant da kechki ovqat qilishgan; keyingi gapda 'The restaurant owner's son'.", "Они ужинали в ресторане – restaurant; в следующем предложении: «The restaurant owner's son»."),
      h=("Paragraph 5: where do people usually have dinner when they travel? The next sentence names the place.", "5-xatboshi: sayohatda odamlar odatda qayerda kechki ovqat qiladi? Keyingi gap bu joyni nomlaydi.", "Абзац 5: где обычно ужинают в поездке? Следующее предложение называет это место.")),
  gap(6, ["write"], E("The teacher asked them to write a report. The last sentence: 'I decided to write about the craftsmen'.", "O‘qituvchi ulardan hisobot yozishni – write so‘ragan. Oxirgi gap: 'I decided to write about the craftsmen'.", "Учитель попросил написать отчёт – write. Последнее предложение: «I decided to write about the craftsmen»."),
      h=("Last paragraph: what do you do with a report? The same verb appears in the final sentence.", "Oxirgi xatboshi: hisobot bilan nima qilasiz? Xuddi shu fe’l oxirgi gapda bor.", "Последний абзац: что делают с отчётом? Тот же глагол есть в последнем предложении.")),
 ]})

# ------------------------------------------------------------------ R2
texts = [
 ("The Night Garden", "A world of magic, talking animals and a lost princess. At over six hundred pages, this is the first book in a series of five – and readers say you will want all of them."),
 ("Ten Days Without Wi-Fi", "Fourteen-year-old Timur is sent to his grandparents' village with no internet. His diary of disasters with goats, cousins and a broken bicycle will have you laughing out loud."),
 ("Beyond the Stars", "The true story of a woman who calculated flight paths for the first space missions, at a time when few people believed women could be scientists."),
 ("The Lost Caravan", "A merchant disappears on the Silk Road, and only a twelve-year-old girl notices the clues. Follow the maps and try to solve the mystery before she does."),
 ("Hero of the Steppe", "A graphic novel told almost entirely in pictures, with only a few words on each page. Perfect for readers who find long texts hard work."),
 ("Easy Classics: The Hound", "A famous detective story rewritten for B1 learners. Every chapter has a word list with difficult words explained, and a free audio version."),
 ("Short and Sweet", "Twenty short stories by different writers, none of them longer than ten pages – ideal for reading on the bus to school."),
 ("Planet in Danger", "Clear, colourful facts about climate change, with a practical list of things young people can do at home and at school to help."),
]
statements = opts(
 "You enjoy solving mysteries.",                          # A -> 10
 "You want a long story that continues in other books.",  # B -> 7
 "You want to learn how to help the environment.",        # C -> 14
 "You prefer true stories about real people.",            # D -> 9
 "You are looking for a book about sport.",               # E extra
 "You only have time to read on short journeys.",         # F -> 13
 "You want something that will make you laugh.",          # G -> 8
 "You want help with difficult words while you read.",    # H -> 12
 "You prefer pictures to long texts.",                    # I -> 11
 "You want a book written by a teenager.",                # J extra
)
answers = ["B", "G", "D", "A", "I", "H", "F", "C"]
why = [
 E("Over six hundred pages, the first of a series of five.", "Olti yuz sahifadan ortiq, besh kitobli turkumning birinchisi.", "Больше шестисот страниц, первая из пяти книг серии."),
 E("A diary of disasters that 'will have you laughing out loud'.", "'Sizni qotib-qotib kuldiradigan' baxtsizliklar kundaligi.", "Дневник неудач, который «заставит вас смеяться вслух»."),
 E("'The true story of a woman who calculated flight paths.'", "'Parvoz yo‘llarini hisoblagan ayolning haqiqiy hikoyasi.'", "«Подлинная история женщины, рассчитывавшей траектории полётов»."),
 E("A disappearance, clues, and 'try to solve the mystery'.", "G‘oyib bo‘lish, izlar va 'sirni ochishga urinib ko‘ring'.", "Исчезновение, улики и «попробуйте разгадать тайну»."),
 E("'Told almost entirely in pictures' for readers who find long texts hard.", "'Deyarli butunlay rasmlarda' – uzun matnni qiyin deb biladiganlar uchun.", "«Почти полностью в картинках» – для тех, кому трудно читать длинные тексты."),
 E("A word list with difficult words explained in every chapter.", "Har bobda qiyin so‘zlar tushuntirilgan lug‘at.", "В каждой главе список трудных слов с объяснениями."),
 E("Stories of under ten pages, 'ideal for reading on the bus'.", "O‘n sahifadan qisqa hikoyalar, 'avtobusda o‘qish uchun ideal'.", "Рассказы короче десяти страниц, «идеально для чтения в автобусе»."),
 E("A practical list of things young people can do to help.", "Yoshlar yordam berish uchun qila oladigan amaliy ishlar ro‘yxati.", "Практический список того, чем молодёжь может помочь."),
]
hints = [
 ("Text 7: how long is the book, and is it the only one?", "7-matn: kitob qanchalik uzun va u yagonami?", "Текст 7: какой длины книга и одна ли она?"),
 ("Text 8: what will this diary make you do?", "8-matn: bu kundalik sizni nima qilishga majbur qiladi?", "Текст 8: что с вами сделает этот дневник?"),
 ("Text 9: is this story invented or real?", "9-matn: bu hikoya to‘qilganmi yoki haqiqiy?", "Текст 9: эта история вымышленная или реальная?"),
 ("Text 10: what does only the girl notice, and what can the reader try to do?", "10-matn: faqat qiz nimani sezadi va kitobxon nima qilishga urinishi mumkin?", "Текст 10: что замечает только девочка и что может попробовать сделать читатель?"),
 ("Text 11: how is this story told – with many words or few?", "11-matn: bu hikoya qanday aytilgan – ko‘p so‘z bilanmi yoki kam?", "Текст 11: как рассказана эта история – много слов или мало?"),
 ("Text 12: what does every chapter have?", "12-matn: har bir bobda nima bor?", "Текст 12: что есть в каждой главе?"),
 ("Text 13: how long are the stories, and where are they ideal to read?", "13-matn: hikoyalar qanchalik uzun va ularni qayerda o‘qish ideal?", "Текст 13: какой длины рассказы и где их идеально читать?"),
 ("Text 14: besides facts, what does the book give young people?", "14-matn: faktlardan tashqari kitob yoshlarga nima beradi?", "Текст 14: что, кроме фактов, книга даёт молодым людям?"),
]
groups.append({"slug": "r2-books-for-teenagers", "exam_part": "R2", "level": "B1", "title": "Books for teenagers", "instructions": {"en": INS["R2"]},
 "stimulus": {"texts": [{"number": 7 + i, "title": t, "body": b} for i, (t, b) in enumerate(texts)], "optionsTitle": "Statements", "options": statements},
 "items": [match(7 + i, answers[i], f"Text {7 + i}", why[i], hints[i]) for i in range(8)]})

# ------------------------------------------------------------------ R3
paras = [
 ("I", "Before 2020, working from home was unusual in most countries – a privilege for a few freelancers and senior staff. Then, almost overnight, millions of office workers found themselves working from their kitchens and bedrooms. Years later, many of them have never gone back to the office full-time."),
 ("II", "For workers, the most obvious benefit is the end of the daily commute. Time once spent in traffic or on crowded buses can be used for sleep, family or exercise, and the money saved on transport and lunches adds up quickly. Many also value the freedom to organise their own day."),
 ("III", "Whether people actually get more done at home is still hotly debated. Some studies have found that home workers are more productive, perhaps because there are fewer interruptions. Others suggest that teamwork suffers and that new ideas, which often come from unplanned conversations, become rarer."),
 ("IV", "Not everyone enjoys the change. Some people feel lonely without colleagues around them, and young employees in particular say it is harder to learn from more experienced staff when they only see them on a screen. The line between work and home can also disappear, with emails arriving late into the evening."),
 ("V", "The effects reach beyond offices. In many large cities, cafés, sandwich shops and dry cleaners that depended on office workers lost much of their trade, while shops in residential areas gained new customers who were now at home during the day."),
 ("VI", "As a result, many organisations have settled on a 'hybrid' model, with staff spending two or three days a week in the office and the rest at home. Supporters say it combines flexibility with real contact; critics reply that it risks combining the disadvantages of both."),
]
headings = opts(
 "Missing the office",                    # A -> IV
 "How to set up a home office",           # B extra
 "A sudden and lasting change",           # C -> I
 "The best of both worlds?",              # D -> VI
 "Goodbye to the daily journey",          # E -> II
 "Why bosses love working from home",     # F extra
 "Do people work harder at home?",        # G -> III
 "Quieter city centres",                  # H -> V
)
p_ans = ["C", "E", "G", "A", "H", "D"]
p_why = [
 E("Almost overnight millions started working at home, and many never went back.", "Deyarli bir kechada millionlab odamlar uydan ishlay boshlagan va ko‘pchiligi qaytmagan.", "Почти за ночь миллионы начали работать из дома, и многие не вернулись."),
 E("No commute: time and money saved.", "Yo‘lga chiqish yo‘q: vaqt va pul tejaladi.", "Не нужно ездить: экономия времени и денег."),
 E("Whether people get more done at home 'is still hotly debated'.", "Odamlar uyda ko‘proq ish qiladimi – 'hali ham qizg‘in bahs'.", "Работают ли люди дома больше – «всё ещё горячо обсуждается»."),
 E("Loneliness without colleagues; harder to learn from experienced staff.", "Hamkasblarsiz yolg‘izlik; tajribali xodimlardan o‘rganish qiyinroq.", "Одиночество без коллег; труднее учиться у опытных сотрудников."),
 E("City-centre cafés and shops lost office-worker customers.", "Shahar markazidagi kafe va do‘konlar ofis xodimlaridan iborat mijozlarini yo‘qotgan.", "Кафе и магазины в центре потеряли клиентов-офисных работников."),
 E("Hybrid work: supporters see the best of both, critics the worst.", "Gibrid ish: tarafdorlar ikkalasining yaxshi tomonini, tanqidchilar yomonini ko‘radi.", "Гибрид: сторонники видят лучшее от обоих, критики – худшее."),
]
p_hint = [
 ("Paragraph I: how quickly did things change, and did people go back?", "I xatboshi: o‘zgarish qanchalik tez bo‘lgan va odamlar qaytishganmi?", "Абзац I: как быстро всё изменилось и вернулись ли люди?"),
 ("Paragraph II: what is 'the most obvious benefit' for workers?", "II xatboshi: xodimlar uchun 'eng aniq foyda' nima?", "Абзац II: какое «самое очевидное преимущество» для работников?"),
 ("Paragraph III: is there one clear answer, or do studies disagree? What is the question?", "III xatboshi: aniq bir javob bormi yoki tadqiqotlar bir-biriga zidmi? Savol nima?", "Абзац III: есть ли один ясный ответ или исследования расходятся? В чём вопрос?"),
 ("Paragraph IV: how do some people feel without colleagues around them?", "IV xatboshi: ba’zi odamlar atrofida hamkasblari bo‘lmasa, o‘zini qanday his qiladi?", "Абзац IV: как себя чувствуют некоторые люди без коллег рядом?"),
 ("Paragraph V: which businesses lost customers, and where were they?", "V xatboshi: qaysi bizneslar mijozlarini yo‘qotgan va ular qayerda edi?", "Абзац V: какие заведения потеряли клиентов и где они находились?"),
 ("Paragraph VI: what is the 'hybrid' model, and why do supporters and critics disagree about it?", "VI xatboshi: 'gibrid' model nima va tarafdorlar bilan tanqidchilar nega kelisha olmaydi?", "Абзац VI: что такое «гибридная» модель и почему сторонники и критики спорят о ней?"),
]
groups.append({"slug": "r3-working-from-home", "exam_part": "R3", "level": "B2", "title": "The new way of working", "instructions": {"en": INS["R3"]},
 "stimulus": {"title": "The new way of working", "paragraphs": [{"label": l, "text": t} for l, t in paras], "optionsTitle": "List of headings", "options": headings},
 "items": [match(15 + i, p_ans[i], f"Paragraph {paras[i][0]}", p_why[i], p_hint[i]) for i in range(6)]})

# ------------------------------------------------------------------ R4
r4 = ("For twenty-five years, Nargiza Usmonova worked as an accountant at a textile factory outside Tashkent. When the factory closed in 2023, she was fifty years old and, for the first time in her life, without a job. She applied for accounting positions all over the city, but the companies that replied seemed to want someone younger.\n\n"
 "It was her daughter, a software developer, who suggested programming. Nargiza laughed. 'I thought computers were for young people,' she says. But with no other offers, she signed up for a free online course and began studying in the evenings, on the family laptop, after everyone else had gone to bed.\n\n"
 "The hardest part, she says, was not the mathematics – she had always been good with numbers – but believing that she belonged. When she later joined an intensive course in a classroom, she was older than the other students by more than twenty years. After the first week, a younger student politely asked whether she was someone's mother, waiting for her child. 'I went home and almost didn't come back,' she admits.\n\n"
 "What kept her going was a practical idea. Many of her former colleagues had started small businesses and were struggling to keep track of their invoices. Nargiza wrote a simple program to do it for them. It was not elegant, but it worked, and when she showed it at an interview with a financial technology company in Tashkent in 2025, it got her the job: her new employer wanted someone who understood both the code and the accounting behind it.\n\n"
 "Today, at weekends, Nargiza runs a club for adults over forty who want to learn programming. Her message to them is always the same: 'Age is not the problem. Fear is.'")
groups.append({"slug": "r4-coding-at-fifty", "exam_part": "R4", "level": "B2", "title": "Starting again at fifty", "instructions": {"en": INS["R4"]},
 "stimulus": {"title": "Starting again at fifty", "passage": r4, "sections": R4_SECTIONS},
 "items": [
  mq(21, "B", "Why did Nargiza lose her job?", ["She wanted to try a new career.", "The place where she worked closed down.", "She made a serious mistake at work.", "She moved to another city."],
     E("'When the factory closed in 2023… without a job.'", "'Fabrika 2023-yilda yopilganda… ishsiz qoldi.'", "«Когда фабрика закрылась в 2023 году… осталась без работы»."),
     ("Paragraph 1: what happened to the factory in 2023?", "1-xatboshi: 2023-yilda fabrikaga nima bo‘ldi?", "Абзац 1: что случилось с фабрикой в 2023 году?")),
  mq(22, "D", "How did Nargiza begin learning to program?", ["She studied at a university.", "Her daughter gave her lessons every day.", "Her old employer paid for a course.", "She took a free course online in the evenings."],
     E("'She signed up for a free online course and began studying in the evenings.'", "'U bepul onlayn kursga yozildi va kechqurunlari o‘qishni boshladi.'", "«Она записалась на бесплатный онлайн-курс и занималась по вечерам»."),
     ("Paragraph 2, last sentence: what kind of course did she take, and when did she study?", "2-xatboshi, oxirgi gap: u qanday kursda o‘qigan va qachon shug‘ullangan?", "Абзац 2, последнее предложение: какой курс она выбрала и когда занималась?")),
  mq(23, "A", "According to Nargiza, what was most difficult?", ["believing in herself", "understanding the mathematics", "paying for her studies", "finding a laptop to use"],
     E("Not the mathematics, but 'believing that she belonged'.", "Matematika emas, balki 'o‘zini shu yerga tegishli deb ishonish'.", "Не математика, а «поверить, что она здесь на своём месте»."),
     ("Paragraph 3, first sentence: the writer says what the hardest part was not, and then what it was.", "3-xatboshi, birinchi gap: muallif eng qiyin qism nima emasligini, keyin nima ekanini aytadi.", "Абзац 3, первое предложение: автор говорит, что самым трудным было не…, а…")),
  mq(24, "C", "Why did the company give Nargiza the job?", ["She was the youngest person they interviewed.", "Her daughter already worked there.", "She combined programming with knowledge of accounting.", "She had a university degree in programming."],
     E("Her employer 'wanted someone who understood both the code and the accounting'.", "Ish beruvchi 'ham kodni, ham buxgalteriyani tushunadigan odam'ni xohlagan.", "Работодатель «хотел человека, понимающего и код, и бухгалтерию»."),
     ("Paragraph 4, last sentence: what kind of person did her new employer want?", "4-xatboshi, oxirgi gap: yangi ish beruvchi qanday odamni xohlagan?", "Абзац 4, последнее предложение: какого человека хотел новый работодатель?")),
  tf(25, "A", "Nargiza's daughter works in software.", E("True: her daughter is 'a software developer'.", "To‘g‘ri: qizi 'dasturiy ta’minot ishlab chiquvchi'.", "Верно: её дочь – «разработчик программ»."),
     ("Paragraph 2, first sentence: what is her daughter's job?", "2-xatboshi, birinchi gap: qizining kasbi nima?", "Абзац 2, первое предложение: кем работает её дочь?")),
  tf(26, "B", "Nargiza had always found numbers difficult.", E("False: 'she had always been good with numbers'.", "Noto‘g‘ri: 'u har doim raqamlar bilan yaxshi ishlagan'.", "Неверно: «она всегда хорошо обращалась с числами»."),
     ("Paragraph 3: find what the text says about her and numbers.", "3-xatboshi: matnda u va raqamlar haqida nima deyilganini toping.", "Абзац 3: найдите, что сказано о ней и числах.")),
  tf(27, "C", "The intensive classroom course lasted six months.", E("No information: the text does not say how long the course was.", "Ma’lumot yo‘q: kurs qancha davom etgani aytilmagan.", "Нет информации: длительность курса не указана."),
     ("Paragraph 3: what does the text tell you about the classroom course? Is its length mentioned?", "3-xatboshi: matn sinfdagi kurs haqida nima deydi? Uning davomiyligi aytilganmi?", "Абзац 3: что сказано о курсе в классе? Упоминается ли его длительность?")),
  tf(28, "A", "Nargiza's first programming job was in Tashkent.", E("True: a financial technology company in Tashkent.", "To‘g‘ri: Toshkentdagi moliyaviy texnologiyalar kompaniyasi.", "Верно: финтех-компания в Ташкенте."),
     ("Paragraph 4: where was the company that interviewed her?", "4-xatboshi: uni suhbatga chaqirgan kompaniya qayerda edi?", "Абзац 4: где находилась компания, которая провела с ней собеседование?")),
  tf(29, "B", "Nargiza now teaches programming to children.", E("False: her club is for adults over forty.", "Noto‘g‘ri: uning klubi qirq yoshdan oshgan kattalar uchun.", "Неверно: её клуб для взрослых старше сорока."),
     ("Last paragraph: who is her weekend club for?", "Oxirgi xatboshi: uning dam olish kunlaridagi klubi kimlar uchun?", "Последний абзац: для кого её клуб выходного дня?")),
 ]})

# ------------------------------------------------------------------ R5
r5 = ("In medicine, a placebo is a treatment with no active ingredient – often nothing more than a sugar pill – which nevertheless makes some patients feel better, simply because they expect it to. For decades the placebo effect was treated mainly as a nuisance: any new drug has to prove in clinical trials that it works better than a placebo, and a large placebo response can make a genuinely useful medicine look ineffective.\n\n"
 "More recently, researchers have begun to study the effect for its own sake, and what they have found is striking. Placebos have little or no effect on the underlying course of most diseases, but they can substantially reduce symptoms such as pain, nausea and fatigue. Brain-imaging studies suggest that this is not simply imagination: when a placebo relieves pain, the brain releases endorphins, the body's own natural painkillers.\n\n"
 "The details of a treatment matter surprisingly much. Two placebo pills tend to work better than one, injections better than pills, and in one study patients reported more relief from a placebo they were told was expensive than from an identical one described as cheap. Colour, packaging and the confidence of the person handing it over all appear to play a part.\n\n"
 "Perhaps most surprising of all is the 'open-label' placebo. In a number of trials, patients with conditions such as irritable bowel syndrome were told plainly that they were receiving sugar pills with no medicine in them – and still reported significant improvement. The ritual of taking a treatment, it seems, can help even when the patient knows the truth.\n\n"
 "The effect has a darker twin. The 'nocebo' effect occurs when negative expectations produce real symptoms: patients warned about possible side effects are more likely to report them, even when they have been given a placebo. Together, the two effects suggest that the way doctors communicate – the time they give, the words they choose, the warmth they show – is not a pleasant extra but part of the treatment itself.")
groups.append({"slug": "r5-placebo-effect", "exam_part": "R5", "level": "C1", "title": "The power of expectation", "instructions": {"en": INS["R5"]},
 "stimulus": {"title": "The power of expectation", "passage": r5, "sections": R5_SECTIONS},
 "items": [
  gap(30, ["sugar"], E("A placebo is 'often nothing more than a sugar pill'.", "Platsebo 'ko‘pincha oddiy shakar – sugar tabletkasi'.", "Плацебо – «часто просто сахарная (sugar) таблетка»."), "ONE WORD and/or A NUMBER",
      "A placebo is often just a (30) ________ pill with no active ingredient.",
      ("Paragraph 1, first sentence: what is a placebo often made of? Look inside the dashes.", "1-xatboshi, birinchi gap: platsebo ko‘pincha nimadan iborat? Tire belgilari ichiga qarang.", "Абзац 1, первое предложение: из чего часто состоит плацебо? Посмотрите внутри тире.")),
  gap(31, ["painkillers"], E("The brain releases endorphins, 'the body's own natural painkillers'.", "Miya endorfinlar – 'tananing o‘z tabiiy og‘riq qoldiruvchilari'ni chiqaradi.", "Мозг выделяет эндорфины – «собственные естественные обезболивающие организма»."), "ONE WORD and/or A NUMBER",
      "When a placebo reduces pain, the brain releases the body's own natural (31) ________.",
      ("Paragraph 2, last sentence: what are endorphins described as? You need a plural noun.", "2-xatboshi, oxirgi gap: endorfinlar qanday ta’riflangan? Ko‘plikdagi ot kerak.", "Абзац 2, последнее предложение: как описаны эндорфины? Нужно существительное во множественном числе.")),
  gap(32, ["expensive"], E("Patients felt more relief from a placebo they were told was expensive.", "Bemorlar qimmat deb aytilgan platsebodan ko‘proq yengillik his qilishgan.", "Пациенты чувствовали больше облегчения от плацебо, названного дорогим."), "ONE WORD and/or A NUMBER",
      "Patients reported more relief from a placebo described as (32) ________ than from a cheap one.",
      ("Paragraph 3: find the study about price. Which description gave more relief?", "3-xatboshi: narx haqidagi tadqiqotni toping. Qaysi ta’rif ko‘proq yengillik bergan?", "Абзац 3: найдите исследование о цене. Какое описание давало больше облегчения?")),
  gap(33, ["told"], E("Patients 'were told plainly that they were receiving sugar pills' and still improved.", "Bemorlarga 'shakar tabletkasi olayotgani ochiq aytilgan', baribir ahvoli yaxshilangan.", "Пациентам «прямо сказали, что они получают сахарные таблетки», и им всё равно стало лучше."), "ONE WORD and/or A NUMBER",
      "In open-label trials, patients were (33) ________ that their pills contained no medicine, but still improved.",
      ("Paragraph 4, second sentence: what happened before patients took the pills? You need a verb in the past participle.", "4-xatboshi, ikkinchi gap: bemorlar tabletkani ichishdan oldin nima bo‘lgan? Fe’lning III shakli kerak.", "Абзац 4, второе предложение: что произошло до того, как пациенты приняли таблетки? Нужно причастие прошедшего времени.")),
  mq(34, "C", "What do the brain-imaging studies show about the placebo effect?", ["It is caused only by imagination.", "It changes the course of most diseases.", "It has a real physical basis in the body.", "It works only for nausea and fatigue."],
     E("It is 'not simply imagination': the brain releases endorphins.", "Bu 'shunchaki tasavvur emas': miya endorfin chiqaradi.", "Это «не просто воображение»: мозг выделяет эндорфины."),
     ("Paragraph 2, last sentence: what does the writer say the effect is not, and what happens in the brain?", "2-xatboshi, oxirgi gap: muallif bu ta’sir nima emasligini aytadi va miyada nima sodir bo‘ladi?", "Абзац 2, последнее предложение: чем, по словам автора, эффект не является и что происходит в мозге?")),
  mq(35, "B", "What does the writer conclude in the final paragraph?", ["Doctors should stop warning patients about side effects.", "How doctors communicate is part of the treatment.", "The nocebo effect is more powerful than the placebo effect.", "Placebos should replace real medicines."],
     E("Communication 'is not a pleasant extra but part of the treatment itself'.", "Muloqot 'yoqimli qo‘shimcha emas, balki davolashning o‘zi bir qismi'.", "Общение – «не приятное дополнение, а часть самого лечения»."),
     ("Last paragraph, last sentence: what does the writer say about the time, words and warmth of doctors?", "Oxirgi xatboshi, oxirgi gap: muallif shifokorlarning vaqti, so‘zlari va iliqligi haqida nima deydi?", "Последний абзац, последнее предложение: что автор говорит о времени, словах и теплоте врачей?")),
 ]})

write("r1-r5-set-05.json", "CEFR75.uz original practice material. Reading set 05 (one set per official part R1–R5). Format: Stage 1 spec, A4.", "practice", groups)
