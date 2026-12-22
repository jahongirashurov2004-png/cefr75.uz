#!/usr/bin/env python3
"""Reading practice set 03 (CEFR75.uz original). Writes content/reading/r1-r5-set-03.json."""
from reading_common import E, INS, R4_SECTIONS, R5_SECTIONS, opts, write, mq, tf, gap, match

groups = []
# ------------------------------------------------------------------ R1
groups.append({"slug": "r1-swim-at-thirty", "exam_part": "R1", "level": "B1", "title": "Learning to swim at thirty", "instructions": {"en": INS["R1"]},
 "stimulus": {"title": "Learning to swim at thirty", "passage":
 "I grew up in Tashkent, far from the sea, and nobody in my family could swim. When my friends went to the pool, I always found a reason to stay at home. I was afraid of the water, and I was too embarrassed to ask anyone for help.\n\n"
 "Last year, when I turned thirty, I decided to stop making excuses. I found a swimming (1) ________ for adults at a sports centre near my office. On the first day, our teacher, a calm woman called Madina, told us that the first thing she has to teach adults is not to be afraid.\n\n"
 "In the first lesson we did not swim at all. We stood in the shallow end and practised breathing: we put our faces in the (2) ________ and breathed out slowly through the nose. It felt silly, but it worked.\n\n"
 "After a few weeks I could float on my back, and by the end of the course I could swim twenty-five metres without stopping. It was not fast, but I was very (3) ________ of myself. The most important thing I learned was not how to swim, but that it is never too (4) ________ to learn something new.\n\n"
 "Now I go to the pool twice a week, usually late in the evening after work. I have even started to (5) ________ my nephew, who is eight, to swim. My mother, who still cannot swim, says she is proud of me. Maybe next year I will (6) ________ her to come with me."},
 "items": [
  gap(1, ["course"], E("You can find a swimming course for adults. Paragraph 4 uses the word: 'by the end of the course'.", "Kattalar uchun suzish kursini topish mumkin. 4-xatboshida: 'by the end of the course'.", "Можно найти курс плавания для взрослых. В 4-м абзаце: «by the end of the course»."),
      h=("Paragraph 2: what kind of lessons can you find at a sports centre? Paragraph 4 uses the same word with 'by the end of the…'.", "2-xatboshi: sport markazida qanday mashg‘ulot topish mumkin? 4-xatboshida xuddi shu so‘z 'by the end of the…' bilan ishlatilgan.", "Абзац 2: какие занятия можно найти в спортивном центре? В абзаце 4 то же слово стоит после «by the end of the…».")),
  gap(2, ["water"], E("They put their faces in the water to practise breathing. Paragraph 1: 'afraid of the water'.", "Nafas olishni mashq qilish uchun yuzlarini suvga – water ga botirishgan. 1-xatboshi: 'afraid of the water'.", "Они опускали лицо в воду (water), чтобы тренировать дыхание. 1-й абзац: «afraid of the water»."),
      h=("Paragraph 3: they are standing in a pool. Where do they put their faces? The word is in the first paragraph.", "3-xatboshi: ular basseynda turibdi. Yuzlarini qayerga botirishadi? So‘z 1-xatboshida bor.", "Абзац 3: они стоят в бассейне. Куда они опускают лицо? Слово есть в первом абзаце.")),
  gap(3, ["proud"], E("'proud of myself'. The last paragraph uses it: 'she is proud of me'.", "'proud of myself' – o‘zimdan faxrlandim. Oxirgi xatboshida: 'she is proud of me'.", "«proud of myself» – гордился собой. В последнем абзаце: «she is proud of me»."),
      h=("Paragraph 4: you need an adjective that goes with 'of myself'. Look at what the mother says in the last paragraph.", "4-xatboshi: 'of myself' bilan keladigan sifat kerak. Oxirgi xatboshida onasi nima deganiga qarang.", "Абзац 4: нужно прилагательное, которое сочетается с «of myself». Посмотрите, что говорит мама в последнем абзаце.")),
  gap(4, ["late"], E("'It is never too late to learn.' The last paragraph: 'usually late in the evening'.", "'Hech qachon kech emas' – never too late. Oxirgi xatboshida: 'usually late in the evening'.", "«Никогда не поздно» – never too late. В последнем абзаце: «usually late in the evening»."),
      h=("Paragraph 4: a common expression – it is never too … to learn. The same word describes the time she goes to the pool.", "4-xatboshi: mashhur ibora – it is never too … to learn. Xuddi shu so‘z u basseynga boradigan vaqtni tasvirlaydi.", "Абзац 4: известное выражение – it is never too … to learn. Это же слово описывает время, когда она ходит в бассейн.")),
  gap(5, ["teach"], E("'start to teach someone to swim'. Paragraph 2: 'the first thing she has to teach adults'.", "'kimgadir suzishni o‘rgatish' – teach. 2-xatboshi: 'the first thing she has to teach adults'.", "«начать учить кого-то плавать» – teach. 2-й абзац: «the first thing she has to teach adults»."),
      h=("Paragraph 5: now she helps her nephew learn. You need a verb – Madina uses the same verb in paragraph 2.", "5-xatboshi: endi u jiyaniga o‘rganishga yordam beradi. Fe’l kerak – Madina 2-xatboshida xuddi shu fe’lni ishlatadi.", "Абзац 5: теперь она помогает племяннику учиться. Нужен глагол – Мадина использует его в абзаце 2.")),
  gap(6, ["ask"], E("'ask her to come with me'. Paragraph 1: 'too embarrassed to ask anyone for help'.", "'undan men bilan borishni so‘rash' – ask. 1-xatboshi: 'too embarrassed to ask anyone for help'.", "«попросить её пойти со мной» – ask. 1-й абзац: «too embarrassed to ask anyone for help»."),
      h=("Last sentence: you need a verb before 'her to come with me'. Paragraph 1 uses it with 'for help'.", "Oxirgi gap: 'her to come with me' dan oldin fe’l kerak. 1-xatboshida u 'for help' bilan ishlatilgan.", "Последнее предложение: перед «her to come with me» нужен глагол. В абзаце 1 он стоит с «for help».")),
 ]})

# ------------------------------------------------------------------ R2
texts = [
 ("WordStack", "Learn new words with flashcards that come back just before you forget them. Download your word lists once and study anywhere – the app works without an internet connection."),
 ("TalkBuddy", "Book a 30-minute video call with a native speaker from the UK, the USA or Australia. Choose a topic, talk, and pay only for the lessons you take."),
 ("Grammar Gym", "One short grammar quiz every day – it takes about five minutes. Keep your streak going and watch your level rise week by week."),
 ("NewsEasy", "Real news stories from around the world, rewritten in simple English at three levels. Every article also has an audio version read by a professional."),
 ("Pronounce It", "Say a word or sentence into your phone. The app compares your voice with a model speaker and shows you exactly which sounds you need to improve."),
 ("StoryTime", "Colourful interactive stories with games and songs, made for children aged 7 to 12 who are starting to learn English."),
 ("ExamPrep Pro", "Full practice tests with a timer and detailed explanations. A monthly subscription is needed, but you can use every feature free for the first seven days."),
 ("Penfriend", "Write letters to learners in other countries. Before your letter is sent, a volunteer teacher corrects your mistakes and explains them."),
]
statements = opts(
 "You often study in places where there is no internet.",            # A -> 7
 "You want someone to correct your written English.",                 # B -> 14
 "You can only study for a few minutes each day.",                    # C -> 9
 "You want to try the app completely before paying for it.",          # D -> 13
 "You want feedback on how you say words.",                           # E -> 11
 "You want to practise conversation with people from English-speaking countries.",  # F -> 8
 "You are looking for something for a younger brother or sister.",    # G -> 12
 "You want to learn about world events at your level.",               # H -> 10
 "You want to learn several languages in one app.",                   # I extra
 "You want to learn English through films and TV series.",            # J extra
)
answers = ["A", "F", "C", "H", "E", "G", "D", "B"]
why = [
 E("'The app works without an internet connection.'", "'Ilova internetsiz ishlaydi.'", "«Приложение работает без интернета»."),
 E("Video calls with native speakers from the UK, the USA or Australia.", "Buyuk Britaniya, AQSh yoki Avstraliyadagi ona tili egalari bilan video qo‘ng‘iroq.", "Видеозвонки с носителями языка из Великобритании, США или Австралии."),
 E("One quiz a day that 'takes about five minutes'.", "Kuniga bitta test – 'taxminan besh daqiqa'.", "Один тест в день – «около пяти минут»."),
 E("Real news stories rewritten in simple English at three levels.", "Haqiqiy yangiliklar oddiy ingliz tilida, uch darajada.", "Настоящие новости простым английским на трёх уровнях."),
 E("It compares your voice with a model and shows which sounds to improve.", "Ovozingizni namuna bilan solishtirib, qaysi tovushlarni yaxshilash kerakligini ko‘rsatadi.", "Сравнивает ваш голос с образцом и показывает, какие звуки улучшить."),
 E("Made 'for children aged 7 to 12'.", "'7–12 yoshli bolalar uchun' yaratilgan.", "Сделано «для детей 7–12 лет»."),
 E("'You can use every feature free for the first seven days.'", "'Birinchi yetti kun barcha imkoniyatlardan bepul foydalanasiz.'", "«Первые семь дней все функции бесплатны»."),
 E("A volunteer teacher corrects your letters and explains the mistakes.", "Ko‘ngilli o‘qituvchi xatlaringizni tuzatadi va xatolarni tushuntiradi.", "Учитель-волонтёр исправляет ваши письма и объясняет ошибки."),
]
hints = [
 ("Text 7: read the last sentence – what does the app not need?", "7-matn: oxirgi gapni o‘qing – ilovaga nima kerak emas?", "Текст 7: прочитайте последнее предложение – что не нужно приложению?"),
 ("Text 8: who do you talk to, and where are they from?", "8-matn: kim bilan gaplashasiz va ular qayerdan?", "Текст 8: с кем вы разговариваете и откуда эти люди?"),
 ("Text 9: how long does one quiz take?", "9-matn: bitta test qancha vaqt oladi?", "Текст 9: сколько времени занимает один тест?"),
 ("Text 10: what kind of stories are they, and how are they changed?", "10-matn: bu qanday hikoyalar va ular qanday o‘zgartirilgan?", "Текст 10: что это за истории и как они изменены?"),
 ("Text 11: what do you do with your phone, and what does the app show you?", "11-matn: telefon bilan nima qilasiz va ilova sizga nimani ko‘rsatadi?", "Текст 11: что вы делаете с телефоном и что показывает приложение?"),
 ("Text 12: who is this app made for?", "12-matn: bu ilova kimlar uchun yaratilgan?", "Текст 12: для кого сделано это приложение?"),
 ("Text 13: read the second sentence – what happens in the first week?", "13-matn: ikkinchi gapni o‘qing – birinchi haftada nima bo‘ladi?", "Текст 13: прочитайте второе предложение – что происходит в первую неделю?"),
 ("Text 14: what happens to your letter before it is sent?", "14-matn: xatingiz yuborilishidan oldin unga nima bo‘ladi?", "Текст 14: что происходит с вашим письмом перед отправкой?"),
]
groups.append({"slug": "r2-apps-for-learners", "exam_part": "R2", "level": "B1", "title": "Apps for English learners", "instructions": {"en": INS["R2"]},
 "stimulus": {"texts": [{"number": 7 + i, "title": t, "body": b} for i, (t, b) in enumerate(texts)], "optionsTitle": "Statements", "options": statements},
 "items": [match(7 + i, answers[i], f"Text {7 + i}", why[i], hints[i]) for i in range(8)]})

# ------------------------------------------------------------------ R3
paras = [
 ("I", "Almost everyone puts things off sometimes: the essay that is due tomorrow, the phone call we do not want to make, the room that needs cleaning. Surveys suggest that around one adult in five does it so often that it causes real problems, and among university students the figure is much higher."),
 ("II", "For a long time, people saw procrastination as a sign of laziness or poor time management. Psychologists now believe that it has more to do with emotions. We delay a task not because we have no time, but because the task makes us feel bad – bored, anxious or afraid of failing – and avoiding it makes the bad feeling go away, at least for a while."),
 ("III", "Our brains are also designed to prefer rewards that come quickly. The good feeling of finishing an essay is weeks away; the pleasure of checking a phone is immediate. When we have to choose between the two, the present usually wins, even when we know that the future will make us pay for it."),
 ("IV", "And pay we do. Studies of students have found that those who regularly delay work get lower marks, feel more stressed and even sleep worse and catch more colds towards the end of term. The short break from discomfort is followed by a much bigger period of discomfort later."),
 ("V", "One of the most effective strategies is surprisingly simple: make the first step so small that it is hard to say no. Instead of 'write the essay', the goal becomes 'open the document and write one sentence'. Once people have started, they usually continue, because starting is the hardest part."),
 ("VI", "Finally, researchers recommend being kind to yourself. In one study, students who forgave themselves for putting off revision before one exam delayed less before the next one. Criticising ourselves, it seems, only adds to the bad feelings that made us procrastinate in the first place."),
]
headings = opts(
 "Why now beats later",                 # A -> III
 "A very common habit",                 # B -> I
 "Technology will solve the problem",   # C extra
 "Starting small",                      # D -> V
 "A problem of feelings, not time",     # E -> II
 "Famous people who never delayed",     # F extra
 "Forgive and move on",                 # G -> VI
 "The price we pay",                    # H -> IV
)
p_ans = ["B", "E", "A", "H", "D", "G"]
p_why = [
 E("Almost everyone does it; one adult in five does it often.", "Deyarli hamma shunday qiladi; har besh kattadan biri tez-tez.", "Почти все так делают; каждый пятый взрослый – часто."),
 E("It is not laziness but emotions: we avoid tasks that make us feel bad.", "Bu dangasalik emas, his-tuyg‘u: yomon his uyg‘otadigan ishdan qochamiz.", "Дело не в лени, а в эмоциях: мы избегаем задач, вызывающих плохие чувства."),
 E("The brain prefers quick rewards: 'the present usually wins'.", "Miya tez mukofotni afzal ko‘radi: 'hozirgi zamon odatda yutadi'.", "Мозг предпочитает быстрые награды: «настоящее обычно побеждает»."),
 E("Lower marks, stress, poor sleep, more colds – the cost of delaying.", "Past baholar, stress, yomon uyqu, ko‘proq shamollash – kechiktirish narxi.", "Низкие оценки, стресс, плохой сон, простуды – цена откладывания."),
 E("Make the first step tiny: 'open the document and write one sentence'.", "Birinchi qadamni juda kichik qiling: 'hujjatni ochib, bitta gap yozing'.", "Сделайте первый шаг крошечным: «откройте документ и напишите одно предложение»."),
 E("Students who forgave themselves delayed less next time.", "O‘zini kechirgan talabalar keyingi safar kamroq kechiktirgan.", "Студенты, простившие себя, в следующий раз откладывали меньше."),
]
p_hint = [
 ("Paragraph I: how many people put things off, and how often?", "I xatboshi: qancha odam ishni ortga suradi va qanchalik tez-tez?", "Абзац I: сколько людей откладывают дела и как часто?"),
 ("Paragraph II: what did people believe before, and what do psychologists think now?", "II xatboshi: oldin odamlar nimaga ishonishgan va hozir psixologlar nima deb o‘ylaydi?", "Абзац II: что думали раньше и что считают психологи сейчас?"),
 ("Paragraph III compares a reward weeks away with one that comes immediately. Which one wins?", "III xatboshi bir necha hafta keyingi mukofotni darhol keladigan mukofot bilan solishtiradi. Qaysi biri yutadi?", "Абзац III сравнивает награду через несколько недель с немедленной. Какая побеждает?"),
 ("Paragraph IV begins 'And pay we do'. What happens to students who delay?", "IV xatboshi 'And pay we do' bilan boshlanadi. Kechiktiradigan talabalarga nima bo‘ladi?", "Абзац IV начинается с «And pay we do». Что происходит со студентами, которые откладывают?"),
 ("Paragraph V: how big should the first step be?", "V xatboshi: birinchi qadam qanchalik katta bo‘lishi kerak?", "Абзац V: каким должен быть первый шаг?"),
 ("Paragraph VI: what did the students in the study do, and what happened before the next exam?", "VI xatboshi: tadqiqotdagi talabalar nima qilgan va keyingi imtihon oldidan nima bo‘lgan?", "Абзац VI: что сделали студенты в исследовании и что было перед следующим экзаменом?"),
]
groups.append({"slug": "r3-why-we-put-things-off", "exam_part": "R3", "level": "B2", "title": "Why we put things off", "instructions": {"en": INS["R3"]},
 "stimulus": {"title": "Why we put things off", "paragraphs": [{"label": l, "text": t} for l, t in paras], "optionsTitle": "List of headings", "options": headings},
 "items": [match(15 + i, p_ans[i], f"Paragraph {paras[i][0]}", p_why[i], p_hint[i]) for i in range(6)]})

# ------------------------------------------------------------------ R4
r4 = ("On weekdays, Bekzod Rakhimov designs heating systems for an engineering company in Tashkent. At weekends, he swaps his laptop for a rucksack full of ropes and bandages and drives to the Chimgan mountains, where he is one of around thirty volunteers in a mountain rescue team.\n\n"
 "His reason for joining is personal. At nineteen, he twisted his ankle badly on a trail above Beldersay and could not walk. Four members of the team carried him down the mountain on a stretcher – a journey that took three hours. 'They didn't know me, and they didn't ask for anything,' he says. 'I decided that one day I would do the same for someone else.'\n\n"
 "Becoming a volunteer is not easy. New members spend six months learning first aid, navigation and rope work, and everyone, however experienced, must pass a fitness test once a year. 'If you can't carry a stretcher up a steep slope, you're a danger to the team,' Bekzod explains.\n\n"
 "Most calls come in spring and summer, when the number of hikers rises. Very few involve experienced climbers. Far more often, the team is called out to help people who have started walking too late in the day, without enough water, or in ordinary trainers. 'The mountains look close and friendly from the road,' says Bekzod. 'They're not.'\n\n"
 "The night he remembers best was in winter. A teenager had gone missing after a family picnic, and the team searched in the snow for hours before finding him at four in the morning, cold and frightened but alive. None of the volunteers is paid; they use their own cars and pay for their own fuel. Bekzod says that the boy's mother's face that morning was payment enough.\n\n"
 "His advice to hikers is simple: tell someone where you are going, check the weather, and be ready to change your plans. 'Turning back is not a failure,' he says. 'The mountain will still be there next week.'")
groups.append({"slug": "r4-mountain-rescue", "exam_part": "R4", "level": "B2", "title": "Weekends on the mountain", "instructions": {"en": INS["R4"]},
 "stimulus": {"title": "Weekends on the mountain", "passage": r4, "sections": R4_SECTIONS},
 "items": [
  mq(21, "C", "Why did Bekzod become a volunteer?", ["The team offered him a good salary.", "A friend from work asked him to join.", "He wanted to repay the help he had once received.", "His engineering job required it."],
     E("Volunteers once carried him down; he 'decided that one day I would do the same for someone else'.", "Ko‘ngillilar bir paytlar uni pastga olib tushgan; u 'bir kun men ham boshqaga shunday qilaman' deb qaror qilgan.", "Когда-то волонтёры несли его вниз; он «решил, что когда-нибудь сделает то же для другого»."),
     ("Paragraph 2: what happened to him at nineteen, and what did he decide afterwards?", "2-xatboshi: o‘n to‘qqiz yoshida unga nima bo‘lgan va keyin u nima qaror qilgan?", "Абзац 2: что случилось с ним в девятнадцать лет и что он решил потом?")),
  mq(22, "B", "What does the text say about the team's training?", ["It takes one weekend.", "Members' fitness is checked every year.", "Only engineers can take part.", "It happens only in winter."],
     E("'Everyone… must pass a fitness test once a year.'", "'Har kim… yiliga bir marta jismoniy tayyorgarlik sinovidan o‘tishi kerak.'", "«Каждый… должен раз в год сдавать тест на физическую форму»."),
     ("Paragraph 3: how long does training take, and what must everyone do once a year?", "3-xatboshi: tayyorgarlik qancha davom etadi va har kim yiliga bir marta nima qilishi kerak?", "Абзац 3: сколько длится обучение и что каждый должен делать раз в год?")),
  mq(23, "D", "According to Bekzod, most people the team helps", ["are experienced climbers.", "are tourists from abroad.", "have been hurt by animals.", "are not properly prepared."],
     E("They start too late, without enough water, or in ordinary trainers.", "Ular juda kech, yetarli suvsiz yoki oddiy krossovkada yo‘lga chiqishadi.", "Они выходят слишком поздно, без воды или в обычных кроссовках."),
     ("Paragraph 4: what do the people who need help usually forget or do wrong?", "4-xatboshi: yordamga muhtoj odamlar odatda nimani unutadi yoki noto‘g‘ri qiladi?", "Абзац 4: что обычно забывают или делают неправильно люди, которым нужна помощь?")),
  mq(24, "A", "What is the main idea of Bekzod's advice?", ["Be ready to change your plans.", "Never go hiking alone.", "Only walk in summer.", "Always take a stretcher."],
     E("'Be ready to change your plans… Turning back is not a failure.'", "'Rejangizni o‘zgartirishga tayyor bo‘ling… Ortga qaytish – mag‘lubiyat emas.'", "«Будьте готовы изменить планы… Повернуть назад – не поражение»."),
     ("Last paragraph: read his three pieces of advice and what he says about turning back.", "Oxirgi xatboshi: uning uchta maslahatini va ortga qaytish haqida nima deganini o‘qing.", "Последний абзац: прочитайте три его совета и что он говорит о том, чтобы повернуть назад.")),
  tf(25, "B", "Bekzod works full-time as a mountain rescuer.", E("False: he is an engineer on weekdays and a volunteer at weekends.", "Noto‘g‘ri: u ish kunlari muhandis, dam olish kunlari ko‘ngilli.", "Неверно: по будням он инженер, по выходным – волонтёр."),
     ("Paragraph 1: what does he do on weekdays?", "1-xatboshi: u ish kunlari nima qiladi?", "Абзац 1: чем он занимается по будням?")),
  tf(26, "A", "It took three hours to carry Bekzod down the mountain.", E("True: 'a journey that took three hours'.", "To‘g‘ri: 'uch soat davom etgan yo‘l'.", "Верно: «путь, который занял три часа»."),
     ("Paragraph 2: find the sentence about the stretcher.", "2-xatboshi: zambil haqidagi gapni toping.", "Абзац 2: найдите предложение про носилки.")),
  tf(27, "B", "The team receives most of its calls in winter.", E("False: 'Most calls come in spring and summer.'", "Noto‘g‘ri: 'Ko‘pchilik chaqiruvlar bahor va yozda keladi.'", "Неверно: «Больше всего вызовов весной и летом»."),
     ("Paragraph 4, first sentence: when do most calls come?", "4-xatboshi, birinchi gap: ko‘pchilik chaqiruvlar qachon keladi?", "Абзац 4, первое предложение: когда приходит больше всего вызовов?")),
  tf(28, "C", "The teenager had been missing for two days.", E("No information: the text says he was found at four in the morning, but not how long he had been missing.", "Ma’lumot yo‘q: u ertalab soat to‘rtda topilgani aytilgan, lekin qancha vaqt yo‘qolgani aytilmagan.", "Нет информации: сказано, что его нашли в четыре утра, но не сколько он отсутствовал."),
     ("Paragraph 5: what exactly does the text say about time? Does it say how long he was missing?", "5-xatboshi: matn vaqt haqida aynan nima deydi? Qancha vaqt yo‘qolgani aytilganmi?", "Абзац 5: что именно сказано о времени? Сказано ли, сколько он отсутствовал?")),
  tf(29, "A", "The volunteers pay for their own fuel.", E("True: 'they use their own cars and pay for their own fuel'.", "To‘g‘ri: 'ular o‘z mashinalaridan foydalanadi va yoqilg‘ini o‘zlari to‘laydi'.", "Верно: «ездят на своих машинах и сами платят за топливо»."),
     ("Paragraph 5: read the sentence that begins 'None of the volunteers…'.", "5-xatboshi: 'None of the volunteers…' bilan boshlanadigan gapni o‘qing.", "Абзац 5: прочитайте предложение, которое начинается с «None of the volunteers…».")),
 ]})

# ------------------------------------------------------------------ R5
r5 = ("For most of history, boredom has had a bad reputation. Moralists described it as a sign of a lazy mind, and parents treated it as a problem to be solved as quickly as possible. Today, with a smartphone in almost every pocket, many of us are hardly ever bored at all – and research suggests that we will go to remarkable lengths to keep it that way. In one well-known experiment, a large number of participants chose to give themselves a mild electric shock rather than sit alone with their thoughts for just fifteen minutes.\n\n"
 "Yet a growing number of psychologists argue that boredom deserves a better press. They describe it as a signal, much like hunger or pain: an unpleasant feeling whose purpose is to tell us that our current activity is not meeting our needs. Just as hunger pushes us to look for food, boredom pushes us to look for something more meaningful, challenging or interesting to do.\n\n"
 "There is also evidence that boredom can feed creativity. In one study, participants who first spent a quarter of an hour on a deliberately dull task – copying numbers from a telephone directory – were then asked to think of as many uses as possible for a pair of plastic cups. They produced more ideas, and more original ones, than a group who had skipped the dull task. The researchers suggested that boredom had encouraged the participants' minds to wander, and that wandering minds make unexpected connections.\n\n"
 "This does not mean that all boredom is good. People who are bored for long periods, especially those who feel trapped in their situation, are more likely to take risks, eat unhealthily or feel low. The crucial difference, researchers believe, may lie in what we do with the feeling. Boredom that we escape immediately by reaching for a screen teaches us nothing; boredom that we tolerate long enough for the mind to drift can lead somewhere new.\n\n"
 "For parents and teachers, the implication is not that children should be deliberately bored, but that not every minute needs to be filled. A little unstructured time – without lessons, clubs or devices – may be one of the more valuable things we can offer them.")
groups.append({"slug": "r5-in-praise-of-boredom", "exam_part": "R5", "level": "C1", "title": "In praise of boredom", "instructions": {"en": INS["R5"]},
 "stimulus": {"title": "In praise of boredom", "passage": r5, "sections": R5_SECTIONS},
 "items": [
  gap(30, ["15", "fifteen"], E("Participants preferred a mild shock to sitting alone 'for just fifteen minutes'.", "Ishtirokchilar 'atigi o‘n besh daqiqa' yolg‘iz o‘tirishdan ko‘ra yengil tok urishini afzal ko‘rgan.", "Участники предпочли слабый удар током, чем сидеть одним «всего пятнадцать минут»."), "ONE WORD and/or A NUMBER",
      "In one experiment, many people preferred a mild electric shock to sitting alone with their thoughts for (30) ________ minutes.",
      ("Paragraph 1, last sentence: how long were people asked to sit alone?", "1-xatboshi, oxirgi gap: odamlardan qancha vaqt yolg‘iz o‘tirish so‘ralgan?", "Абзац 1, последнее предложение: сколько времени людей просили посидеть одним?")),
  gap(31, ["signal"], E("Psychologists 'describe it as a signal, much like hunger or pain'.", "Psixologlar uni 'ochlik yoki og‘riq kabi signal' deb ta’riflaydi.", "Психологи «описывают её как сигнал, подобный голоду или боли»."), "ONE WORD and/or A NUMBER",
      "Some psychologists see boredom as a (31) ________ that our current activity is not meeting our needs.",
      ("Paragraph 2, second sentence: boredom is compared with hunger or pain. What do the psychologists call it?", "2-xatboshi, ikkinchi gap: zerikish ochlik yoki og‘riq bilan solishtiriladi. Psixologlar uni nima deb atashadi?", "Абзац 2, второе предложение: скуку сравнивают с голодом или болью. Как её называют психологи?")),
  gap(32, ["cups"], E("Participants thought of uses 'for a pair of plastic cups'.", "Ishtirokchilar 'bir juft plastik stakan' uchun foydalanish usullarini o‘ylashgan.", "Участники придумывали применения «для пары пластиковых стаканчиков»."), "ONE WORD and/or A NUMBER",
      "After a dull task, people thought of more uses for plastic (32) ________.",
      ("Paragraph 3: after copying numbers, what objects did people have to think of uses for?", "3-xatboshi: raqamlarni ko‘chirgandan keyin odamlar qaysi buyumlardan foydalanish usullarini o‘ylashi kerak edi?", "Абзац 3: для каких предметов люди придумывали применения после переписывания номеров?")),
  gap(33, ["wander", "drift"], E("Boredom encourages minds 'to wander'; tolerated boredom lets the mind 'drift'.", "Zerikish fikrni 'wander' – kezishga undaydi; chidalgan zerikish fikrni 'drift' qilishga imkon beradi.", "Скука побуждает мысли «wander» – блуждать; выдержанная скука позволяет мыслям «drift»."), "ONE WORD and/or A NUMBER",
      "Researchers think boredom may help because it allows our minds to (33) ________.",
      ("Paragraph 3, last sentence, and paragraph 4, last sentence: what do the researchers say minds do when we are bored? You need a verb.", "3-xatboshining va 4-xatboshining oxirgi gaplari: zerikkanda fikr nima qiladi deyiladi? Fe’l kerak.", "Последние предложения абзацев 3 и 4: что, по словам исследователей, делают мысли, когда нам скучно? Нужен глагол.")),
  mq(34, "B", "Why does the writer compare boredom with hunger?", ["to show that bored people often eat too much", "to suggest that boredom has a useful purpose", "to prove that boredom is a physical illness", "to explain why children are always hungry"],
     E("Like hunger, boredom 'pushes us to look for something more meaningful' – it has a purpose.", "Ochlik kabi zerikish 'bizni mazmunliroq narsa izlashga undaydi' – uning maqsadi bor.", "Как и голод, скука «подталкивает искать что-то более осмысленное» – у неё есть цель."),
     ("Paragraph 2: what does hunger push us to do, and what does boredom push us to do?", "2-xatboshi: ochlik bizni nimaga undaydi, zerikish-chi?", "Абзац 2: к чему подталкивает голод и к чему – скука?")),
  mq(35, "D", "What is the writer's main point in the final paragraph?", ["Children should be made to feel bored every day.", "Schools should offer more after-school clubs.", "Devices are the main cause of boredom in children.", "Children benefit from some time that is not planned."],
     E("'Not every minute needs to be filled'; a little unstructured time may be valuable.", "'Har bir daqiqani to‘ldirish shart emas'; ozgina erkin vaqt qimmatli bo‘lishi mumkin.", "«Не каждую минуту нужно заполнять»; немного свободного времени может быть ценным."),
     ("Last paragraph: the writer says what the implication is not, and then what it is. Focus on the second part.", "Oxirgi xatboshi: muallif avval xulosa nima emasligini, keyin nima ekanini aytadi. Ikkinchi qismiga e’tibor bering.", "Последний абзац: автор говорит, каким вывод не является, а затем – каков он. Сосредоточьтесь на второй части.")),
 ]})

write("r1-r5-set-03.json", "CEFR75.uz original practice material. Reading set 03 (one set per official part R1–R5). Format: Stage 1 spec, A4.", "practice", groups)
