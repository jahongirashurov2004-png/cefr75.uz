#!/usr/bin/env python3
"""Reading practice set 04 (CEFR75.uz original). Writes content/reading/r1-r5-set-04.json."""
from reading_common import E, INS, R4_SECTIONS, R5_SECTIONS, opts, write, mq, tf, gap, match

groups = []
# ------------------------------------------------------------------ R1
groups.append({"slug": "r1-margilan-silk", "exam_part": "R1", "level": "B1", "title": "From silkworm to scarf", "instructions": {"en": INS["R1"]},
 "stimulus": {"title": "From silkworm to scarf", "passage":
 "Margilan, in the Fergana Valley, has been famous for silk for hundreds of years. At the Yodgorlik silk factory, visitors can watch every stage of the process, from the silkworm to the finished scarf. The whole process is long and slow, and almost everything is still done by hand.\n\n"
 "Silk begins with a small caterpillar called a silkworm. For about a month it does nothing but eat the leaves of the mulberry (1) ________, which grows in almost every village in the valley. Then it spins a cocoon around itself from a single thread that can be more than a kilometre (2) ________. It takes about three thousand cocoons to make one silk scarf.\n\n"
 "At the factory, workers put the cocoons into hot (3) ________ to make the threads soft. They find the end of each thread and wind it onto a wooden wheel. Several threads are twisted together to make one strong thread, which is then washed in cold water and dried in the sun.\n\n"
 "Margilan is famous for ikat, a technique in which the threads are coloured (4) ________ the fabric is woven, not after. This is what gives ikat its soft, cloud-like patterns. Weaving ikat by hand is slow: even an experienced weaver can (5) ________ only about two metres of fabric a day.\n\n"
 "Before you leave, visit the factory shop, where you can (6) ________ scarves, fabric and clothes made on the looms you have just seen. Many visitors buy a scarf as a present – it is a piece of history that you can wear. The mulberry tree outside the shop is said to be over a hundred years old."},
 "items": [
  gap(1, ["tree"], E("Silkworms eat the leaves of the mulberry tree. The last sentence: 'The mulberry tree outside the shop'.", "Ipak qurti tut daraxti – mulberry tree barglarini yeydi. Oxirgi gap: 'The mulberry tree outside the shop'.", "Шелкопряд ест листья тутового дерева – mulberry tree. Последнее предложение: «The mulberry tree outside the shop»."),
      h=("Paragraph 2: leaves grow on what? The same word comes after 'mulberry' in the very last sentence.", "2-xatboshi: barglar nimada o‘sadi? Xuddi shu so‘z eng oxirgi gapda 'mulberry' dan keyin keladi.", "Абзац 2: на чём растут листья? Это же слово стоит после «mulberry» в самом последнем предложении.")),
  gap(2, ["long"], E("'more than a kilometre long' – we need an adjective for length. Paragraph 1: 'long and slow'.", "'bir kilometrdan uzun' – uzunlik uchun sifat kerak. 1-xatboshi: 'long and slow'.", "«длиной больше километра» – нужно прилагательное длины. 1-й абзац: «long and slow»."),
      h=("Paragraph 2: a thread can be more than a kilometre … – which adjective describes length? Paragraph 1 uses it about the process.", "2-xatboshi: ip bir kilometrdan … bo‘lishi mumkin – uzunlikni qaysi sifat bildiradi? 1-xatboshida jarayon haqida ishlatilgan.", "Абзац 2: нить может быть больше километра … – какое прилагательное описывает длину? В абзаце 1 оно о процессе.")),
  gap(3, ["water"], E("Cocoons are put into hot water to soften the threads. The paragraph also says 'washed in cold water'.", "Pillalar iplarni yumshatish uchun issiq suvga – water ga solinadi. Xatboshida 'washed in cold water' ham bor.", "Коконы кладут в горячую воду (water), чтобы нити стали мягкими. В абзаце также: «washed in cold water»."),
      h=("Paragraph 3: what do you put things into to make them soft? The end of the same paragraph says threads are washed in cold …", "3-xatboshi: narsalarni yumshatish uchun ularni nimaga solasiz? Shu xatboshining oxirida iplar sovuq … da yuviladi deyilgan.", "Абзац 3: во что кладут вещи, чтобы они стали мягкими? В конце абзаца нити моют в холодной …")),
  gap(4, ["before"], E("Ikat threads are coloured before weaving, 'not after'. The last paragraph begins 'Before you leave'.", "Ikat iplari to‘qishdan oldin bo‘yaladi, 'not after'. Oxirgi xatboshi 'Before you leave' bilan boshlanadi.", "Нити икат красят до ткачества, «not after». Последний абзац начинается с «Before you leave»."),
      h=("Paragraph 4: the threads are coloured … the fabric is woven, 'not after'. You need the opposite of 'after'.", "4-xatboshi: iplar mato to‘qilishidan … bo‘yaladi, 'not after'. 'after' ning teskarisi kerak.", "Абзац 4: нити красят … того, как ткань соткана, «not after». Нужна противоположность «after».")),
  gap(5, ["make"], E("A weaver can make only about two metres a day. Paragraph 2: 'to make one silk scarf'.", "To‘quvchi kuniga atigi ikki metr make qila oladi. 2-xatboshi: 'to make one silk scarf'.", "Ткач может сделать (make) только около двух метров в день. 2-й абзац: «to make one silk scarf»."),
      h=("Paragraph 4: you need a verb after 'can' – what does a weaver do with fabric? Paragraph 2 uses it about a scarf.", "4-xatboshi: 'can' dan keyin fe’l kerak – to‘quvchi mato bilan nima qiladi? 2-xatboshida ro‘mol haqida ishlatilgan.", "Абзац 4: после «can» нужен глагол – что ткач делает с тканью? В абзаце 2 он про шарф.")),
  gap(6, ["buy"], E("In a shop you can buy things. The next sentence: 'Many visitors buy a scarf'.", "Do‘konda narsa sotib olasiz – buy. Keyingi gap: 'Many visitors buy a scarf'.", "В магазине можно купить – buy. Следующее предложение: «Many visitors buy a scarf»."),
      h=("Last paragraph: what can you do in a shop? Read the next sentence about visitors.", "Oxirgi xatboshi: do‘konda nima qilish mumkin? Mehmonlar haqidagi keyingi gapni o‘qing.", "Последний абзац: что можно делать в магазине? Прочитайте следующее предложение о посетителях.")),
 ]})

# ------------------------------------------------------------------ R2
texts = [
 ("Clean Charvak", "Spend your Saturdays in July collecting rubbish along the shores of Charvak Lake. Gloves and bags are provided, and a bus leaves from Tashkent at 7 am."),
 ("Happy Paws Shelter", "Our dogs need feeding, walking and lots of attention. Volunteers must be at least 16 and able to come every morning for one week."),
 ("Summer School Helpers", "Help our teachers run English games and songs for children aged 8 to 10. You need at least B1 English and lots of energy."),
 ("Hospital Library", "Take a trolley of books round the wards, help patients choose something to read, and read aloud to older patients whose eyes are tired."),
 ("Green Streets", "Water the young trees planted in city parks this spring. We start at 6 am and finish by 9, before the day gets hot."),
 ("City Food Bank", "Sort and pack donated food at weekends. After 40 hours you will receive a certificate that you can include in university applications."),
 ("Family Letters Project", "Help a history museum by typing up scanned letters and diaries from the last century. All the work is done online, at any time that suits you."),
 ("Zaamin Trail Camp", "Join a two-week camp in Zaamin National Park, repairing mountain paths. You will sleep in tents and cook together over a fire."),
]
statements = opts(
 "You want to help the environment near water.",                 # A -> 7
 "You love animals and can give a whole week of mornings.",       # B -> 8
 "You want to volunteer without leaving your home.",              # C -> 13
 "You want a document that will help you apply to university.",   # D -> 12
 "You would like to spend two weeks living outdoors.",            # E -> 14
 "You want to use your English with young children.",             # F -> 9
 "You prefer to work in the cool early hours.",                   # G -> 11
 "You would like to read to people who are ill.",                 # H -> 10
 "You want to be paid for your work.",                            # I extra
 "You would like to volunteer in another country.",               # J extra
)
answers = ["A", "B", "F", "H", "G", "D", "C", "E"]
why = [
 E("Collecting rubbish along the shores of Charvak Lake.", "Chorvoq ko‘li qirg‘oqlarida axlat yig‘ish.", "Сбор мусора на берегах Чарвакского озера."),
 E("Dogs need care; you must come every morning for one week.", "Itlarga g‘amxo‘rlik kerak; bir hafta har kuni ertalab kelishingiz kerak.", "Собакам нужна забота; приходить каждое утро в течение недели."),
 E("English games for children aged 8 to 10; B1 English needed.", "8–10 yoshli bolalar uchun ingliz tilidagi o‘yinlar; B1 darajasi kerak.", "Английские игры для детей 8–10 лет; нужен уровень B1."),
 E("Read aloud to older patients in hospital.", "Shifoxonadagi keksa bemorlarga ovoz chiqarib o‘qish.", "Читать вслух пожилым пациентам в больнице."),
 E("Work from 6 to 9 am, 'before the day gets hot'.", "Soat 6 dan 9 gacha, 'kun isimasidan oldin'.", "С 6 до 9 утра, «пока не стало жарко»."),
 E("A certificate after 40 hours for university applications.", "40 soatdan keyin universitetga topshirish uchun sertifikat.", "Сертификат после 40 часов для поступления в университет."),
 E("'All the work is done online, at any time.'", "'Barcha ish onlayn, istalgan vaqtda.'", "«Вся работа онлайн, в любое время»."),
 E("A two-week camp; you sleep in tents.", "Ikki haftalik lager; chodirlarda uxlaysiz.", "Двухнедельный лагерь; вы спите в палатках."),
]
hints = [
 ("Text 7: where do the volunteers work, and what do they collect?", "7-matn: ko‘ngillilar qayerda ishlaydi va nimani yig‘ishadi?", "Текст 7: где работают волонтёры и что они собирают?"),
 ("Text 8: who needs your help, and how often must you come?", "8-matn: kimga yordamingiz kerak va qanchalik tez-tez kelishingiz kerak?", "Текст 8: кому нужна ваша помощь и как часто нужно приходить?"),
 ("Text 9: who are the games for, and what level do you need?", "9-matn: o‘yinlar kimlar uchun va qaysi daraja kerak?", "Текст 9: для кого игры и какой нужен уровень?"),
 ("Text 10: who do you help in the wards, and how?", "10-matn: palatalarda kimga va qanday yordam berasiz?", "Текст 10: кому и как вы помогаете в палатах?"),
 ("Text 11: look at the times – why do they finish by 9?", "11-matn: vaqtlarga qarang – nega soat 9 da tugatishadi?", "Текст 11: посмотрите на время – почему они заканчивают к 9?"),
 ("Text 12: what do you receive after 40 hours, and what can you use it for?", "12-matn: 40 soatdan keyin nima olasiz va undan nima uchun foydalanasiz?", "Текст 12: что вы получаете после 40 часов и для чего это можно использовать?"),
 ("Text 13: where is all the work done?", "13-matn: barcha ish qayerda bajariladi?", "Текст 13: где выполняется вся работа?"),
 ("Text 14: how long is the camp, and where do you sleep?", "14-matn: lager qancha davom etadi va qayerda uxlaysiz?", "Текст 14: сколько длится лагерь и где вы спите?"),
]
groups.append({"slug": "r2-summer-volunteering", "exam_part": "R2", "level": "B1", "title": "Summer volunteering projects", "instructions": {"en": INS["R2"]},
 "stimulus": {"texts": [{"number": 7 + i, "title": t, "body": b} for i, (t, b) in enumerate(texts)], "optionsTitle": "Statements", "options": statements},
 "items": [match(7 + i, answers[i], f"Text {7 + i}", why[i], hints[i]) for i in range(8)]})

# ------------------------------------------------------------------ R3
paras = [
 ("I", "On a summer afternoon, the centre of a large city can be several degrees hotter than the countryside around it. Scientists call this the 'urban heat island'. Roads, roofs and walls absorb the sun's heat during the day and release it slowly at night, so the city never really cools down."),
 ("II", "Trees are one of the simplest ways to fight this. Their leaves block sunlight before it reaches the ground, and they release water vapour, which cools the air around them. On a hot day, a street lined with trees can be noticeably cooler than a similar street without them."),
 ("III", "The benefits go beyond temperature. Trees trap dust and some kinds of air pollution, which helps people with breathing problems. Studies have also found that people who live near parks and tree-lined streets report less stress and feel more satisfied with their lives."),
 ("IV", "There are economic reasons, too. Houses on green streets often sell for higher prices, and buildings shaded by trees need less air conditioning, which lowers electricity bills. Some research even suggests that shoppers spend more time – and money – on streets with trees."),
 ("V", "However, planting the wrong tree in the wrong place can create new problems. Some fast-growing species need large amounts of water, which is a serious issue in dry regions. Others have roots that break pavements, or produce pollen that causes allergies in spring."),
 ("VI", "Many cities, including Tashkent, have started large tree-planting programmes. Experts welcome them but warn that the real work begins after planting: young trees need regular watering and care for several years, and without it, many of them die before they can give any shade at all."),
]
headings = opts(
 "Money grows on trees",              # A -> IV
 "Why cities get so hot",             # B -> I
 "Trees that grow in the desert",     # C extra
 "Nature's air conditioning",         # D -> II
 "Planting is only the beginning",    # E -> VI
 "Good for body and mind",            # F -> III
 "The oldest tree in the world",      # G extra
 "Choosing the wrong tree",           # H -> V
)
p_ans = ["B", "D", "F", "A", "H", "E"]
p_why = [
 E("It explains the 'urban heat island': cities absorb heat and stay hot.", "'Shahar issiqlik oroli' tushuntiriladi: shaharlar issiqlikni yutib, issiq qoladi.", "Объясняется «городской остров тепла»: города поглощают тепло и не остывают."),
 E("Leaves give shade and release water vapour, cooling the air.", "Barglar soya beradi va suv bug‘i chiqarib havoni sovutadi.", "Листья дают тень и выделяют водяной пар, охлаждая воздух."),
 E("Cleaner air for breathing, and less stress for people nearby.", "Nafas olish uchun toza havo va yaqin atrofdagilar uchun kamroq stress.", "Чище воздух для дыхания и меньше стресса у жителей."),
 E("Higher house prices, lower electricity bills, shoppers spend more.", "Uy narxlari oshadi, elektr to‘lovlari kamayadi, xaridorlar ko‘proq sarflaydi.", "Дома дороже, счета за электричество ниже, покупатели тратят больше."),
 E("Some trees need too much water, break pavements or cause allergies.", "Ba’zi daraxtlar juda ko‘p suv talab qiladi, yo‘laklarni buzadi yoki allergiya keltiradi.", "Некоторые деревья требуют много воды, ломают тротуары или вызывают аллергию."),
 E("'The real work begins after planting': young trees need years of care.", "'Asl ish ekishdan keyin boshlanadi': yosh daraxtlar yillar davomida parvarish talab qiladi.", "«Настоящая работа начинается после посадки»: молодым деревьям нужен уход годами."),
]
p_hint = [
 ("Paragraph I: compare the city centre with the countryside. What does the paragraph explain?", "I xatboshi: shahar markazini qishloq joylar bilan solishtiring. Xatboshi nimani tushuntiradi?", "Абзац I: сравните центр города с сельской местностью. Что объясняет абзац?"),
 ("Paragraph II: what two things do leaves do, and what is the result on a hot day?", "II xatboshi: barglar qanday ikki ishni qiladi va issiq kunda natija qanday?", "Абзац II: какие две вещи делают листья и каков результат в жаркий день?"),
 ("Paragraph III: look for one benefit for breathing and one for how people feel.", "III xatboshi: nafas olish uchun bitta va odamlar kayfiyati uchun bitta foydani toping.", "Абзац III: найдите одну пользу для дыхания и одну – для самочувствия людей."),
 ("Paragraph IV starts 'There are economic reasons, too'. What do house prices, bills and shoppers have in common?", "IV xatboshi 'There are economic reasons, too' bilan boshlanadi. Uy narxlari, to‘lovlar va xaridorlarning umumiy jihati nima?", "Абзац IV начинается с «There are economic reasons, too». Что общего у цен на дома, счетов и покупателей?"),
 ("Paragraph V begins with 'However'. What problems can some trees cause?", "V xatboshi 'However' bilan boshlanadi. Ba’zi daraxtlar qanday muammolar keltirib chiqaradi?", "Абзац V начинается с «However». Какие проблемы могут создавать некоторые деревья?"),
 ("Paragraph VI: what do experts warn about after the trees are planted?", "VI xatboshi: daraxtlar ekilgandan keyin mutaxassislar nima haqida ogohlantiradi?", "Абзац VI: о чём предупреждают эксперты после посадки деревьев?"),
]
groups.append({"slug": "r3-trees-in-the-city", "exam_part": "R3", "level": "B2", "title": "Why cities need trees", "instructions": {"en": INS["R3"]},
 "stimulus": {"title": "Why cities need trees", "paragraphs": [{"label": l, "text": t} for l, t in paras], "optionsTitle": "List of headings", "options": headings},
 "items": [match(15 + i, p_ans[i], f"Paragraph {paras[i][0]}", p_why[i], p_hint[i]) for i in range(6)]})

# ------------------------------------------------------------------ R4
r4 = ("For eleven years, Aygul Bekmuratova taught English at a secondary school in Nukus. Every autumn, her best students asked her the same question: where could they buy English books? The honest answer was nowhere nearby. Books had to be ordered from Tashkent, and they often took weeks to arrive.\n\n"
 "In 2019 she decided to do something about it. With about three hundred books from her own shelves and from friends who were happy to clear some space, she rented a small room near the university and opened a shop with four tables and a coffee machine. She called it 'Kitob va Choy' – 'Books and Tea'.\n\n"
 "The first year was much harder than she had expected. On some days not a single customer came in. 'People walked past, looked through the window and kept walking,' she remembers. To pay the rent, she sold her car and went back to giving private lessons in the evenings.\n\n"
 "The turning point came almost by accident. A group of her former students asked if they could meet in the shop on Saturday mornings to talk about the books they were reading. Aygul agreed, and the reading club grew quickly. Soon parents who came to collect their children were staying for tea, looking at the shelves – and buying.\n\n"
 "Today the shop has around four thousand books and two part-time employees. Aygul has also started a project with a group of volunteers to translate children's stories from English into Karakalpak, so that younger readers can enjoy them in their own language. The first three titles appeared last spring.\n\n"
 "When people ask her for advice, Aygul always says the same thing: 'Don't wait until everything is perfect. If I had waited for the right moment, I would still be waiting.'")
groups.append({"slug": "r4-bookshop-in-nukus", "exam_part": "R4", "level": "B2", "title": "Books and tea in Nukus", "instructions": {"en": INS["R4"]},
 "stimulus": {"title": "Books and tea in Nukus", "passage": r4, "sections": R4_SECTIONS},
 "items": [
  mq(21, "A", "Why did Aygul open the shop?", ["Her students could not easily get English books.", "She wanted to leave teaching for ever.", "A publisher in Tashkent asked her to.", "She had inherited a large collection of books."],
     E("Students asked where to buy English books; the answer was 'nowhere nearby'.", "O‘quvchilar ingliz tilidagi kitoblarni qayerdan olish mumkinligini so‘rashgan; javob 'yaqin atrofda hech qayerda'.", "Ученики спрашивали, где купить английские книги; ответ – «поблизости нигде»."),
     ("Paragraph 1: what question did students ask every autumn, and what was the answer?", "1-xatboshi: o‘quvchilar har kuzda qanday savol berishgan va javob nima edi?", "Абзац 1: какой вопрос ученики задавали каждую осень и каков был ответ?")),
  mq(22, "C", "What happened during the shop's first year?", ["It became popular very quickly.", "Aygul stopped teaching completely.", "Aygul had money problems.", "The shop moved to a bigger room."],
     E("She sold her car to pay the rent and gave private lessons again.", "U ijara haqini to‘lash uchun mashinasini sotgan va yana xususiy dars bergan.", "Она продала машину, чтобы платить аренду, и снова давала частные уроки."),
     ("Paragraph 3: what did she have to do to pay the rent?", "3-xatboshi: ijara haqini to‘lash uchun u nima qilishga majbur bo‘lgan?", "Абзац 3: что ей пришлось сделать, чтобы платить аренду?")),
  mq(23, "B", "What changed the situation for the shop?", ["an advertisement in a newspaper", "a weekly meeting of young readers", "a visit from a famous writer", "a new coffee machine"],
     E("Former students started a Saturday reading club; parents stayed and bought books.", "Sobiq o‘quvchilar shanba kuni kitobxonlar klubini boshlashgan; ota-onalar qolib, kitob sotib olishgan.", "Бывшие ученики начали субботний читательский клуб; родители оставались и покупали книги."),
     ("Paragraph 4: what did her former students ask, and who started buying books?", "4-xatboshi: sobiq o‘quvchilari nima so‘rashgan va kim kitob sotib ola boshlagan?", "Абзац 4: о чём попросили бывшие ученики и кто начал покупать книги?")),
  mq(24, "D", "What is the main message of Aygul's advice?", ["Always plan everything carefully.", "Opening a shop is too risky.", "Teachers should not run businesses.", "Start before conditions are perfect."],
     E("'Don't wait until everything is perfect.'", "'Hammasi mukammal bo‘lishini kutmang.'", "«Не ждите, пока всё будет идеально»."),
     ("Last paragraph: what does she say about waiting?", "Oxirgi xatboshi: u kutish haqida nima deydi?", "Последний абзац: что она говорит об ожидании?")),
  tf(25, "A", "Aygul used to work as a teacher.", E("True: she taught English for eleven years.", "To‘g‘ri: u o‘n bir yil ingliz tilidan dars bergan.", "Верно: она одиннадцать лет преподавала английский."),
     ("Paragraph 1, first sentence: what was her job?", "1-xatboshi, birinchi gap: uning kasbi nima edi?", "Абзац 1, первое предложение: кем она работала?")),
  tf(26, "B", "The first books in the shop came from a publisher.", E("False: they came from her own shelves and from friends.", "Noto‘g‘ri: ular o‘z javonlaridan va do‘stlaridan kelgan.", "Неверно: книги были с её полок и от друзей."),
     ("Paragraph 2: where did the first three hundred books come from?", "2-xatboshi: dastlabki uch yuz kitob qayerdan kelgan?", "Абзац 2: откуда взялись первые триста книг?")),
  tf(27, "B", "The reading club meets on weekday evenings.", E("False: it meets on Saturday mornings.", "Noto‘g‘ri: u shanba kuni ertalab yig‘iladi.", "Неверно: клуб встречается по субботам утром."),
     ("Paragraph 4: when did the students want to meet?", "4-xatboshi: o‘quvchilar qachon uchrashmoqchi bo‘lishgan?", "Абзац 4: когда ученики хотели встречаться?")),
  tf(28, "C", "The shop now sells more books online than in the shop.", E("No information: the text does not mention online sales.", "Ma’lumot yo‘q: matnda onlayn savdo haqida gap yo‘q.", "Нет информации: об онлайн-продажах не сказано."),
     ("Paragraph 5: what does the text say about the shop today? Is anything said about selling online?", "5-xatboshi: matn bugungi do‘kon haqida nima deydi? Onlayn sotish haqida biror narsa aytilganmi?", "Абзац 5: что сказано о магазине сегодня? Говорится ли что-нибудь о продажах онлайн?")),
  tf(29, "B", "The translated stories are written for adults.", E("False: they are children's stories for younger readers.", "Noto‘g‘ri: ular kichik kitobxonlar uchun bolalar hikoyalari.", "Неверно: это детские истории для юных читателей."),
     ("Paragraph 5: what kind of stories are being translated, and for whom?", "5-xatboshi: qanday hikoyalar tarjima qilinmoqda va kimlar uchun?", "Абзац 5: какие истории переводят и для кого?")),
 ]})

# ------------------------------------------------------------------ R5
r5 = ("We like to believe that we judge other people carefully, on the basis of what they say and do. Research suggests otherwise. In a series of experiments at Princeton University, participants who saw an unfamiliar face for just one hundred milliseconds – a tenth of a second – made judgements about how trustworthy, competent or likeable the person was. Remarkably, those snap judgements were very similar to the ones made by participants who were given as long as they wanted.\n\n"
 "Such impressions are not random. Different observers tend to agree with each other to a striking degree about which faces look friendly, aggressive or reliable. We appear to rely on a small set of cues – the curve of the mouth, the shape of the eyebrows, the width of the face – and to read them in broadly similar ways. Agreement, however, is not the same as accuracy.\n\n"
 "When researchers compare face-based judgements with how people actually behave, the link is weak at best. Someone who looks trustworthy is not, on average, much more honest than someone who does not. Yet the consequences of these judgements are real. In studies of elections, candidates whose faces were rated as more competent by people who knew nothing about them won a clear majority of the races. Similar effects have been found in hiring, in sentencing decisions and in the size of loans people are offered.\n\n"
 "First impressions are also remarkably persistent. Once formed, they act as a filter through which later information is interpreted: a friendly gesture from someone we have already judged cold may be read as insincere. Impressions can change, but research suggests this usually requires information that contradicts them clearly and is repeated more than once.\n\n"
 "None of this means we can simply switch off a process that happens in a fraction of a second. But we can reduce its influence. Interviewers who ask every candidate the same structured questions make fairer decisions than those who rely on a general feeling, and simply knowing how quickly we judge may make us a little slower to trust our first reaction – and a little readier to give people a second chance.")
groups.append({"slug": "r5-first-impressions", "exam_part": "R5", "level": "C1", "title": "The science of first impressions", "instructions": {"en": INS["R5"]},
 "stimulus": {"title": "The science of first impressions", "passage": r5, "sections": R5_SECTIONS},
 "items": [
  gap(30, ["100"], E("Participants saw a face 'for just one hundred milliseconds'.", "Ishtirokchilar yuzni 'atigi yuz millisoniya' ko‘rishgan.", "Участники видели лицо «всего сто миллисекунд»."), "ONE WORD and/or A NUMBER",
      "People judged unfamiliar faces after seeing them for only (30) ________ milliseconds.",
      ("Paragraph 1: how long did participants see each face? Look for the number before 'milliseconds'.", "1-xatboshi: ishtirokchilar har bir yuzni qancha vaqt ko‘rishgan? 'milliseconds' dan oldingi sonni toping.", "Абзац 1: сколько времени участники видели каждое лицо? Найдите число перед «milliseconds».")),
  gap(31, ["agree"], E("'Different observers tend to agree with each other.'", "'Turli kuzatuvchilar bir-biri bilan rozi bo‘lishga moyil.'", "«Разные наблюдатели склонны соглашаться друг с другом»."), "ONE WORD and/or A NUMBER",
      "Different people tend to (31) ________ about which faces look reliable.",
      ("Paragraph 2, second sentence: what do different observers tend to do with each other? You need a verb.", "2-xatboshi, ikkinchi gap: turli kuzatuvchilar bir-biri bilan nima qilishga moyil? Fe’l kerak.", "Абзац 2, второе предложение: что разные наблюдатели склонны делать друг с другом? Нужен глагол.")),
  gap(32, ["competent"], E("Candidates whose faces were rated 'more competent' won most races.", "Yuzi 'more competent' deb baholangan nomzodlar ko‘pchilik saylovda g‘olib bo‘lgan.", "Кандидаты, чьи лица оценили как «more competent», выиграли большинство выборов."), "ONE WORD and/or A NUMBER",
      "In elections, candidates whose faces looked more (32) ________ won most of the races.",
      ("Paragraph 3: find the sentence about elections. How were the winners' faces rated?", "3-xatboshi: saylovlar haqidagi gapni toping. G‘oliblarning yuzlari qanday baholangan?", "Абзац 3: найдите предложение о выборах. Как оценивали лица победителей?")),
  gap(33, ["repeated"], E("Change usually needs information that contradicts the impression 'and is repeated more than once'.", "O‘zgarish odatda taassurotga zid va 'bir necha marta takrorlangan' ma’lumotni talab qiladi.", "Для изменения обычно нужна информация, которая противоречит впечатлению «и повторяется не раз»."), "ONE WORD and/or A NUMBER",
      "A first impression usually changes only when clear contradicting information is (33) ________.",
      ("Paragraph 4, last sentence: what usually has to happen to the information more than once?", "4-xatboshi, oxirgi gap: ma’lumot bilan bir necha marta odatda nima sodir bo‘lishi kerak?", "Абзац 4, последнее предложение: что обычно должно происходить с информацией больше одного раза?")),
  mq(34, "C", "What point does the writer make about people agreeing with each other's judgements?", ["It shows that faces reveal personality.", "It happens only with familiar faces.", "It does not prove that the judgements are correct.", "It is the result of careful thinking."],
     E("'Agreement, however, is not the same as accuracy.'", "'Biroq kelishuv aniqlik bilan bir xil emas.'", "«Однако согласие – это не то же самое, что точность»."),
     ("Paragraph 2, last sentence: the writer contrasts agreement with something else.", "2-xatboshi, oxirgi gap: muallif kelishuvni boshqa narsaga qarama-qarshi qo‘yadi.", "Абзац 2, последнее предложение: автор противопоставляет согласие чему-то другому.")),
  mq(35, "A", "What is the writer's purpose in the final paragraph?", ["to suggest ways of limiting the effect of first impressions", "to argue that first impressions are usually right", "to warn readers never to trust strangers", "to describe a new experiment at Princeton"],
     E("It says 'we can reduce its influence' and gives examples: structured interviews and awareness.", "'Biz uning ta’sirini kamaytirishimiz mumkin' deydi va misollar keltiradi: tuzilgan suhbatlar va xabardorlik.", "Говорит, что «мы можем уменьшить её влияние», и приводит примеры: структурированные собеседования и осознанность."),
     ("Last paragraph: after 'But we can…', what does the writer recommend?", "Oxirgi xatboshi: 'But we can…' dan keyin muallif nimani tavsiya qiladi?", "Последний абзац: что автор советует после «But we can…»?")),
 ]})

write("r1-r5-set-04.json", "CEFR75.uz original practice material. Reading set 04 (one set per official part R1–R5). Format: Stage 1 spec, A4.", "practice", groups)
