#!/usr/bin/env python3
"""Reading paper for Mock 3 (CEFR75.uz original, purpose mock). Writes content/reading/r1-r5-mock-03.json."""
from reading_common import E, INS, R4_SECTIONS, R5_SECTIONS, opts, write, mq, tf, gap, match

groups = []
# ------------------------------------------------------------------ R1
groups.append({"slug": "m3-r1-school-garden", "exam_part": "R1", "level": "B1", "title": "Our school garden", "instructions": {"en": INS["R1"]},
 "stimulus": {"title": "Our school garden", "passage":
 "Two years ago there was nothing behind our school except dry ground and some old chairs. Then our biology teacher, Mrs Rahimova, had an idea: why not turn the space into a garden? At first many students laughed, but today the garden is the most popular place in the school.\n\n"
 "We started in early spring. Every class was given a small piece of (1) ________, and each class chose what to grow. My class planted tomatoes, cucumbers and herbs, and the class next to us chose flowers. The first job was hard work: we had to remove stones and dig for many hours.\n\n"
 "The summer in our city is very hot, so some parents helped us to build a simple system that collects rain from the roof of the school. Now we use this (2) ________ for the plants every morning before lessons, and we never have to use water from the tap.\n\n"
 "In September we had our first harvest. We picked so many tomatoes that the school kitchen used them to make salad for (3) ________ for a whole week. The rest we sold at the school autumn fair, and with the money we bought new tools and more seeds. In this way, our garden now pays for (4) ________.\n\n"
 "The garden itself is small, but it has changed our school. Students who were never interested in biology now ask Mrs Rahimova questions about plants and insects, and some of them (5) ________ in the garden during their breaks. Some even eat their lunch there. Last month a newspaper wrote an article about us, and two other schools have asked for advice. Mrs Rahimova says she is very (6) ________ of us. Everyone in our class is proud of what we have done."},
 "items": [
  gap(1, ["ground"], E("Each class got a small piece of land. The text uses the word in paragraph 1: 'dry ground'.", "Har bir sinfga kichik yer berildi. 1-xatboshida: 'dry ground'.", "Каждому классу дали участок земли. В 1-м абзаце: «dry ground».")),
  gap(2, ["water"], E("The system collects rain, i.e. water, which they use for the plants; compare 'water from the tap'.", "Tizim yomg‘ir, ya’ni water yig‘adi; solishtiring: 'water from the tap'.", "Система собирает дождь, то есть water; ср. «water from the tap».")),
  gap(3, ["lunch"], E("The kitchen made salad for a school meal. The last paragraph uses the word: 'eat their lunch there'.", "Oshxona maktab taomi uchun salat tayyorladi. Oxirgi xatboshida: 'eat their lunch there'.", "Кухня готовила салат к школьному обеду. В последнем абзаце: «eat their lunch there».")),
  gap(4, ["itself"], E("Money from selling vegetables buys tools and seeds, so the garden 'pays for itself'. Next paragraph: 'The garden itself is small'.", "Sabzavot sotishdan tushgan pul asbob va urug‘ga ketadi, demak bog‘ 'pays for itself'. Keyingi xatboshida: 'The garden itself'.", "Деньги от продажи идут на инструменты и семена – сад «pays for itself». Далее: «The garden itself».")),
  gap(5, ["work"], E("We need a verb: students work in the garden in their breaks. Paragraph 2: 'hard work'.", "Fe’l kerak: o‘quvchilar tanaffusda bog‘da work qiladi. 2-xatboshida: 'hard work'.", "Нужен глагол: ученики work в саду на переменах. 2-й абзац: «hard work».")),
  gap(6, ["proud"], E("'proud of' someone. The last sentence: 'Everyone in our class is proud'.", "'proud of' – kimdandir faxrlanish. Oxirgi gapda: 'is proud'.", "«proud of» – гордиться. Последнее предложение: «is proud».")),
 ]})

# ------------------------------------------------------------------ R2
texts = [
 ("Robotics Club", "Build and program your own robot from a kit. Every Thursday after school. In the spring the best team will travel to Tashkent to compete in the national robot competition."),
 ("Debate Society", "Learn to argue your point clearly and listen to the other side. We meet on Mondays and practise in English, so it is also great preparation for speaking exams."),
 ("Eco Team", "Help to keep our school green. We organise recycling, plant trees around the school and once a month clean the banks of the river near the park."),
 ("Chess Club", "Open to all levels, from complete beginners to players with a rating. Experienced members teach newcomers the basic moves in the first month."),
 ("School Newspaper", "Write articles, interview teachers and take photos for our monthly newspaper. We also need students who are good at drawing to make the cartoons."),
 ("First Aid Course", "A six-week course run by a nurse from the local hospital. You will learn what to do in an emergency and receive a certificate at the end."),
 ("Volleyball Team", "Training three times a week, including Saturday mornings. You must be fit and ready to play matches against other schools in our region."),
 ("Theatre Group", "We are preparing a play for the end of the year. We need actors, but also people to make costumes, design the stage and work the lights."),
]
statements = opts(
 "You have never played but would like to learn a thinking game.",       # A -> 10
 "You want to improve your spoken English by discussing ideas.",          # B -> 8
 "You want to represent the school in a sport.",                          # C -> 13
 "You are good at art and want your pictures to be printed.",             # D -> 11
 "You care about the environment and like working outdoors.",             # E -> 9
 "You want to be on stage, or to help behind it.",                        # F -> 14
 "You want to learn skills that could save someone's life.",              # G -> 12
 "You enjoy technology and want to take part in a competition.",          # H -> 7
 "You want a club that meets during the summer holidays.",                # I extra
 "You want to learn to cook traditional dishes.",                          # J extra
)
answers = ["H", "B", "E", "A", "D", "G", "C", "F"]
why = [
 E("Program a robot; the best team goes to the national robot competition.", "Robotni dasturlash; eng yaxshi jamoa milliy musobaqaga boradi.", "Программирование робота; лучшая команда едет на национальные соревнования."),
 E("Practise arguing 'in English… great preparation for speaking exams'.", "'Ingliz tilida' bahslashish – 'speaking imtihonlariga yaxshi tayyorgarlik'.", "Дебаты «на английском… отличная подготовка к экзамену по говорению»."),
 E("Recycling, planting trees and cleaning the river banks – outdoors and green.", "Qayta ishlash, daraxt ekish, daryo bo‘yini tozalash – ochiq havoda.", "Переработка, посадка деревьев, уборка берегов – на свежем воздухе."),
 E("Open to 'complete beginners'; members teach newcomers the basic moves.", "'Mutlaq boshlovchilar' uchun ochiq; a’zolar yangilarga asosiy yurishlarni o‘rgatadi.", "Открыт для «полных новичков»; опытные учат основным ходам."),
 E("They need students 'good at drawing to make the cartoons' for the newspaper.", "Gazeta uchun 'karikatura chizadigan' o‘quvchilar kerak.", "Нужны ученики, которые «хорошо рисуют», для карикатур в газете."),
 E("A first aid course: 'what to do in an emergency'.", "Birinchi yordam kursi: 'favqulodda holatda nima qilish kerak'.", "Курс первой помощи: «что делать в экстренной ситуации»."),
 E("Play matches against other schools in the region.", "Viloyatdagi boshqa maktablar bilan o‘yinlar.", "Матчи против других школ региона."),
 E("They need actors, and also people for costumes, stage and lights.", "Aktyorlar va kostyum, sahna, yorug‘lik uchun odamlar kerak.", "Нужны актёры, а также люди для костюмов, сцены и света."),
]
groups.append({"slug": "m3-r2-after-school-clubs", "exam_part": "R2", "level": "B1", "title": "After-school clubs", "instructions": {"en": INS["R2"]},
 "stimulus": {"texts": [{"number": 7 + i, "title": t, "body": b} for i, (t, b) in enumerate(texts)], "optionsTitle": "Statements", "options": statements},
 "items": [match(7 + i, answers[i], f"Text {7 + i}", why[i]) for i in range(8)]})

# ------------------------------------------------------------------ R3
paras = [
 ("I", "Every year, the world produces more than 50 million tonnes of electronic waste: old phones, laptops, televisions and chargers. That is more than the weight of all the commercial aircraft ever built. Yet only around a fifth of it is officially collected and recycled; the rest is thrown away, stored in drawers or shipped abroad."),
 ("II", "This is a waste in more than one sense. A tonne of old phones contains far more gold than a tonne of rock from a gold mine, as well as silver, copper and rare metals that are expensive and difficult to extract. Some experts have started calling discarded electronics an 'urban mine'."),
 ("III", "When electronics are dumped or burned, however, they can be dangerous. Many devices contain lead, mercury and other toxic substances that can leak into soil and water. In some countries, workers – including children – break devices apart by hand without protection, breathing in harmful smoke."),
 ("IV", "Part of the problem is the way products are designed. Batteries are often glued in place, screws require special tools, and spare parts are hard to find. When a device is difficult to open, it is usually cheaper to replace it than to repair it, so many working products end up in the bin."),
 ("V", "Some governments are trying to change this. The European Union has passed laws requiring phone makers to make batteries replaceable and to supply spare parts for several years. Supporters call it the 'right to repair', and they hope it will make devices last much longer."),
 ("VI", "Individuals can make a difference too. Using a phone for four years instead of two halves its environmental impact. Before buying something new, it is worth asking whether the old device can be repaired, sold or given away, and when it truly cannot be used, taking it to an official collection point."),
]
headings = opts(
 "Treasure in the rubbish",            # A -> II
 "What each of us can do",             # B -> VI
 "A growing mountain of waste",        # C -> I
 "New laws to keep devices working",   # D -> V
 "The history of the mobile phone",    # E extra
 "A risk to health",                   # F -> III
 "Made to be thrown away?",            # G -> IV
 "Recycling is now easy everywhere",   # H extra
)
p_ans = ["C", "A", "F", "G", "D", "B"]
p_why = [
 E("Over 50 million tonnes a year, and only a fifth is recycled.", "Yiliga 50 million tonnadan ortiq, faqat beshdan biri qayta ishlanadi.", "Более 50 млн тонн в год, перерабатывается лишь пятая часть."),
 E("Old phones contain more gold than mined rock – an 'urban mine'.", "Eski telefonlarda konidagi toshdan ko‘ra ko‘proq oltin bor – 'shahar koni'.", "В старых телефонах больше золота, чем в руде, – «городская шахта»."),
 E("Toxic substances leak, and workers breathe harmful smoke.", "Zaharli moddalar sizadi, ishchilar zararli tutunni nafas oladi.", "Ядовитые вещества просачиваются, рабочие вдыхают вредный дым."),
 E("Products are designed so they are hard to repair, so they end up in the bin.", "Mahsulotlar ta’mirlash qiyin qilib loyihalanadi, shuning uchun axlatga tushadi.", "Устройства сложно ремонтировать, поэтому их выбрасывают."),
 E("EU laws require replaceable batteries and spare parts – the 'right to repair'.", "YeI qonunlari almashtiriladigan batareya va ehtiyot qismlarni talab qiladi.", "Законы ЕС требуют сменных батарей и запчастей – «право на ремонт»."),
 E("Use devices longer, repair, sell or give away, use collection points.", "Qurilmalardan uzoqroq foydalanish, ta’mirlash, sotish yoki berib yuborish.", "Пользоваться дольше, ремонтировать, продавать или отдавать."),
]
groups.append({"slug": "m3-r3-electronic-waste", "exam_part": "R3", "level": "B2", "title": "The problem of electronic waste", "instructions": {"en": INS["R3"]},
 "stimulus": {"title": "The problem of electronic waste", "paragraphs": [{"label": l, "text": t} for l, t in paras], "optionsTitle": "List of headings", "options": headings},
 "items": [match(15 + i, p_ans[i], f"Paragraph {paras[i][0]}", p_why[i]) for i in range(6)]})

# ------------------------------------------------------------------ R4
r4 = ("When Timur Yusupov told his parents he wanted to spend a gap year working on a farm in New Zealand before university, they were not enthusiastic. His father, an engineer, worried that he would lose the habit of studying; his mother simply thought it was too far away. In the end they agreed on one condition: that he would pay for the flight himself.\n\n"
 "It took Timur eight months of weekend work in a computer repair shop to save the money. 'Looking back, that was the first lesson of the year,' he says. 'I had never had to save for anything big before. When I finally bought the ticket, I felt like an adult for the first time.'\n\n"
 "The farm, two hours from the nearest town, kept sheep and grew apples. The work was physically harder than anything Timur had done. He got up at five, spent his days outside in all weather, and in the first weeks was often too tired to call home. His English, which had seemed good at school, was tested by the farmer's strong accent and a vocabulary of tools and animals he had never learned.\n\n"
 "Gradually, things became easier. He learned to drive a tractor, to repair fences and, to his own surprise, to cook for the other workers, who came from Chile, Germany and Japan. 'We had one language in common, English, and we used it all day, for everything,' he says. 'After three months I stopped translating in my head.'\n\n"
 "Timur is now in his second year studying agricultural engineering in Tashkent – a subject he had not even considered before the farm. His father admits his fears were unfounded: 'He studies harder now than he did at school, because he knows why he is doing it.' Timur's advice to students thinking about a gap year is practical: 'Have a plan, save your own money, and expect the first month to be the worst.'")
groups.append({"slug": "m3-r4-gap-year", "exam_part": "R4", "level": "B2", "title": "A year on the other side of the world", "instructions": {"en": INS["R4"]},
 "stimulus": {"title": "A year on the other side of the world", "passage": r4, "sections": R4_SECTIONS},
 "items": [
  mq(21, "C", "What condition did Timur's parents set?", ["He had to study English before he left.", "He had to come home after six months.", "He had to buy his own plane ticket.", "He had to choose a university first."], E("They agreed 'that he would pay for the flight himself'.", "Ular 'parvoz uchun o‘zi to‘lashi' sharti bilan rozi bo‘lishdi.", "Они согласились при условии, что «он сам оплатит перелёт».")),
  mq(22, "A", "What does Timur say he learned from saving for the ticket?", ["He felt grown-up for the first time.", "Computer repair was not the job for him.", "Flights to New Zealand are very expensive.", "His parents had been right to worry."], E("'When I finally bought the ticket, I felt like an adult for the first time.'", "'Chiptani sotib olganimda, birinchi marta o‘zimni katta odamdek his qildim.'", "«Когда я купил билет, впервые почувствовал себя взрослым».")),
  mq(23, "D", "In the first weeks on the farm, Timur", ["refused to do the physical work.", "spoke to his family every evening.", "found the farmer's English easy to understand.", "had difficulty with some English words he needed."], E("His English was tested by 'a vocabulary of tools and animals he had never learned'.", "Ingliz tili 'hech o‘rganmagan asbob va hayvon so‘zlari' bilan sinovdan o‘tdi.", "Его английский проверяли «слова про инструменты и животных, которых он не учил».")),
  mq(24, "B", "How did the year affect Timur's studies?", ["He decided not to go to university.", "It led him to a subject he had not thought of before.", "He now studies less than he did at school.", "He chose to study languages."], E("He studies agricultural engineering, 'a subject he had not even considered before the farm'.", "U 'fermadan oldin o‘ylamagan' qishloq xo‘jaligi muhandisligini o‘qiydi.", "Он изучает агроинженерию – «предмет, о котором раньше даже не думал».")),
  tf(25, "B", "Both of Timur's parents supported his plan from the beginning.", E("False: 'they were not enthusiastic'.", "Noto‘g‘ri: 'ular unchalik xursand emas edi'.", "Неверно: «они не были в восторге».")),
  tf(26, "A", "Timur worked at weekends to pay for his trip.", E("True: 'eight months of weekend work in a computer repair shop'.", "To‘g‘ri: 'kompyuter ta’mirlash ustaxonasida sakkiz oy dam olish kunlari ishlash'.", "Верно: «восемь месяцев работы по выходным в мастерской».")),
  tf(27, "C", "The farm paid Timur more than he had expected.", E("No information: the text does not mention his pay.", "Ma’lumot yo‘q: matnda maosh haqida gap yo‘q.", "Нет информации: о зарплате ничего не сказано.")),
  tf(28, "A", "The other workers on the farm came from several countries.", E("True: they came from Chile, Germany and Japan.", "To‘g‘ri: ular Chili, Germaniya va Yaponiyadan edi.", "Верно: из Чили, Германии и Японии.")),
  tf(29, "B", "Timur says the first month of a gap year is usually the easiest.", E("False: he says 'expect the first month to be the worst'.", "Noto‘g‘ri: 'birinchi oy eng qiyin bo‘ladi' deydi.", "Неверно: «первый месяц будет самым трудным».")),
 ]})

# ------------------------------------------------------------------ R5
r5 = ("For most of the twentieth century, linguists assumed that bilingualism was, at best, a neutral condition and, at worst, a disadvantage. Children raised with two languages, it was believed, would become confused, mix their languages and fall behind their monolingual classmates. Some educational authorities actively discouraged immigrant parents from using their native language at home.\n\n"
 "That view began to change in 1962, when two researchers in Montreal, Elizabeth Peal and Wallace Lambert, compared bilingual and monolingual ten-year-olds and found that the bilingual children performed better on a range of intelligence tests. Their study was small and later criticised, but it encouraged a generation of researchers to look again at what learning two languages does to the brain.\n\n"
 "The most influential idea to emerge was that of a 'bilingual advantage' in executive function – the set of mental skills that allow us to focus attention, ignore distractions and switch between tasks. The theory is elegant: because bilinguals must constantly suppress one language while using the other, they get daily practice in controlling attention. Some studies even suggested that lifelong bilingualism could delay the symptoms of dementia by four to five years.\n\n"
 "In the past decade, however, the bilingual advantage has become one of the most disputed claims in psychology. Large studies involving thousands of participants have often failed to find it, and critics argue that early positive results may reflect publication bias – the tendency of journals to publish exciting findings and reject studies that find no effect. Differences in social background between bilingual and monolingual groups may also have distorted results.\n\n"
 "Where does this leave parents and teachers? On one point, at least, researchers now broadly agree: bilingualism does not harm children's development. Bilingual children may know slightly fewer words in each language than monolingual peers, but their total vocabulary across both languages is usually similar, and the gap tends to close with age. Whether or not a second language makes us cleverer, the old fear that it makes us less clever has been firmly rejected.")
groups.append({"slug": "m3-r5-bilingual-brain", "exam_part": "R5", "level": "C1", "title": "The bilingual brain", "instructions": {"en": INS["R5"]},
 "stimulus": {"title": "The bilingual brain", "passage": r5, "sections": R5_SECTIONS},
 "items": [
  gap(30, ["1962"], E("Peal and Lambert published their comparison in 1962.", "Peal va Lambert taqqoslashni 1962-yilda o‘tkazgan.", "Пил и Ламберт провели сравнение в 1962 году."), "ONE WORD and/or A NUMBER", "A study carried out in Montreal in (30) ________ found that bilingual children did better on intelligence tests."),
  gap(31, ["attention"], E("Bilinguals suppress one language, which gives 'daily practice in controlling attention'.", "Ikki tillilar bir tilni bosib turadi, bu 'diqqatni boshqarishda kundalik mashq' beradi.", "Двуязычные подавляют один язык – это «ежедневная тренировка контроля внимания (attention)»."), "ONE WORD and/or A NUMBER", "According to the theory, bilinguals regularly practise controlling their (31) ________."),
  gap(32, ["dementia"], E("Some studies suggested bilingualism could delay the symptoms of dementia.", "Ba’zi tadqiqotlar ikki tillilik dementia alomatlarini kechiktirishi mumkinligini aytgan.", "Некоторые исследования предполагали, что двуязычие отсрочивает симптомы dementia."), "ONE WORD and/or A NUMBER", "Some research claimed that speaking two languages all one's life might delay the signs of (32) ________."),
  gap(33, ["vocabulary"], E("Bilingual children's 'total vocabulary across both languages is usually similar'.", "Ikki tilli bolalarning 'ikkala tildagi umumiy vocabulary si odatda o‘xshash'.", "«Общий vocabulary на двух языках обычно сопоставим»."), "ONE WORD and/or A NUMBER", "When both languages are counted, bilingual children's total (33) ________ is usually about the same as that of monolinguals."),
  mq(34, "C", "What is meant by 'publication bias' in the text?", ["Journals prefer studies written in English.", "Researchers hide the names of participants.", "Studies with positive results are more likely to be published.", "Bilingual researchers publish more papers."], E("It is 'the tendency of journals to publish exciting findings and reject studies that find no effect'.", "Bu 'jurnallarning qiziqarli natijalarni chop etib, natijasiz tadqiqotlarni rad etishi'.", "Это «склонность журналов публиковать яркие результаты и отклонять работы без эффекта».")),
  mq(35, "A", "What is the writer's purpose in the final paragraph?", ["to state what researchers agree on despite the debate", "to prove that bilingual people are more intelligent", "to advise parents to teach only one language", "to criticise the research of Peal and Lambert"], E("It gives the point of broad agreement: bilingualism does not harm development, whatever the debate about advantages.", "Bahsga qaramay kelishilgan nuqtani beradi: ikki tillilik rivojlanishga zarar qilmaydi.", "Даёт точку согласия: двуязычие не вредит развитию, несмотря на споры.")),
 ]})

write("r1-r5-mock-03.json", "CEFR75.uz original. Reading paper for Mock 3 (kept out of practice).", "mock", groups)
