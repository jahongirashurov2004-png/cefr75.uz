#!/usr/bin/env python3
"""Reading paper for Mock 2 (CEFR75.uz original, purpose mock). Writes content/reading/r1-r5-mock-02.json."""
from reading_common import E, INS, R4_SECTIONS, R5_SECTIONS, opts, write, mq, tf, gap, match

groups = []
# ------------------------------------------------------------------ R1
groups.append({"slug": "m2-r1-plov-centre", "exam_part": "R1", "level": "B1", "title": "A visit to the plov centre", "instructions": {"en": INS["R1"]},
 "stimulus": {"title": "A visit to the plov centre", "passage":
 "Last Sunday my cousin from Kazakhstan visited us, and we decided to take him to a famous plov centre in Tashkent. We arrived at about eleven o'clock, because in Tashkent people traditionally eat plov for lunch, not for dinner, and the best plov is often finished by two o'clock.\n\n"
 "The centre was very big and very (1) ________. Hundreds of people were sitting at long tables, talking and laughing. In the yard, cooks were standing next to a huge pot called a kazan. The (2) ________ was so big that it could cook plov for more than a thousand people. My cousin took a lot of photos of the cooks.\n\n"
 "We sat down and ordered plov, salad and green tea. The waiters were very busy, but one of them brought our (3) ________ in less than five minutes. The food was hot and smelled wonderful. The plov had rice, carrots, meat, chickpeas and raisins, and there was a boiled egg on top. My cousin said it was the most delicious plov he had ever (4) ________, and he asked for a second plate.\n\n"
 "After we had eaten, we walked to the TV tower, which is not far from the centre. My cousin was tired but very happy. He said that next time he wants to learn how to (5) ________ plov himself. My grandmother has already promised to teach him, because she says that every man in Uzbekistan should know how to cook a good plov. The (6) ________ he took that day are now on the wall in his room."},
 "items": [
  gap(1, ["busy"], E("We need an adjective for a place with hundreds of people. Paragraph 3 uses it: 'The waiters were very busy'.", "Yuzlab odam bor joyga sifat kerak. 3-xatboshida: 'The waiters were very busy'.", "Нужно прилагательное для места, где сотни людей. В 3-м абзаце: «The waiters were very busy».")),
  gap(2, ["kazan"], E("The huge pot is called a kazan; 'The kazan was so big…' refers back to it.", "Katta qozon 'kazan' deb ataladi; 'The kazan was so big…' unga qaytadi.", "Огромный котёл называется kazan; «The kazan was so big…» отсылает к нему.")),
  gap(3, ["food"], E("The waiter brought what they ordered. The next sentence uses the word: 'The food was hot'.", "Ofitsiant buyurtmani olib keldi. Keyingi gapda: 'The food was hot'.", "Официант принёс заказ. В следующем предложении: «The food was hot».")),
  gap(4, ["eaten"], E("Present perfect after 'had ever' needs the past participle 'eaten'. The text uses it: 'After we had eaten'.", "'had ever' dan keyin III shakl kerak: eaten. Matnda: 'After we had eaten'.", "После «had ever» нужно причастие eaten. В тексте: «After we had eaten».")),
  gap(5, ["cook"], E("'learn how to cook plov'. Grandmother says every man 'should know how to cook a good plov'.", "'plov cook qilishni o‘rganish'. Buvisi: 'should know how to cook a good plov'.", "«научиться cook плов». Бабушка говорит: «should know how to cook a good plov».")),
  gap(6, ["photos"], E("What did he take that day? Paragraph 2: 'My cousin took a lot of photos'.", "U o‘sha kuni nima oldi? 2-xatboshi: 'took a lot of photos'.", "Что он снял в тот день? 2-й абзац: «took a lot of photos».")),
 ]})

# ------------------------------------------------------------------ R2
texts = [
 ("Hotel Samarkand Palace", "A large modern hotel next to the Registan. Every room has a view of the square. There is an indoor swimming pool, a gym and two restaurants. Free airport transfer for all guests."),
 ("Old City Guesthouse", "A family house in the old city with only five rooms around a garden. The owner cooks breakfast every morning with fruit from her own trees. Guests often say they feel like part of the family."),
 ("Silk Road Hostel", "Beds in shared rooms from $10 a night. A shared kitchen where you can cook your own meals, and a noticeboard where travellers find others to share a taxi to Bukhara or Shahrisabz."),
 ("Mountain Camp Omonqo'ton", "Two hours from the city, in the hills. Sleep in yurts and go walking with a local guide during the day. There is no Wi-Fi and the phone signal is weak, so it is a real escape."),
 ("Business Inn", "Near the railway station, ideal for people arriving on the fast train. Meeting rooms can be booked by the hour, and every room has a large desk and fast internet. Breakfast starts at 6 am."),
 ("Ceramics House", "Stay with a family of potters. In the afternoons guests can join a two-hour class and make their own bowl, which the family will fire in their oven and send to your home address."),
 ("Garden Apartments", "Apartments with two bedrooms and a kitchen. Perfect for families: there is a children's playground in the garden, and cots and high chairs are free. Weekly prices are cheaper."),
 ("Starlight Rooftop", "A small hotel known for its rooftop terrace. Every evening at sunset there is live traditional music, and guests can watch the blue domes of the city change colour while they have dinner."),
]
statements = opts(
 "You want to learn a traditional craft during your stay.",              # A -> 12
 "You need to work and hold meetings while travelling.",                  # B -> 11
 "You want to stay somewhere quiet without the internet.",                 # C -> 10
 "You want home-made food in a friendly, small place.",                    # D -> 8
 "You are travelling on a small budget and want to meet other travellers.",# E -> 9
 "You want to enjoy music and a view in the evening.",                     # F -> 14
 "You want to swim without going outside.",                                # G -> 7
 "You are travelling with small children for a week or more.",             # H -> 13
 "You want a hotel that organises day trips by bus.",                      # I extra
 "You want to stay near the airport for an early flight.",                 # J extra
)
answers = ["G", "D", "E", "C", "B", "A", "H", "F"]
why = [
 E("The hotel has 'an indoor swimming pool'.", "Mehmonxonada 'yopiq basseyn' bor.", "В отеле есть «крытый бассейн»."),
 E("Small (five rooms), the owner cooks breakfast, guests feel 'like part of the family'.", "Kichik (5 xona), egasi nonushta tayyorlaydi, mehmonlar o‘zini 'oila a’zosidek' his qiladi.", "Маленький (5 комнат), хозяйка готовит завтрак, гости чувствуют себя «членами семьи»."),
 E("Beds 'from $10 a night' and travellers find others to share a taxi.", "Joylar 'kechasiga 10 dollardan', sayohatchilar birga taksi olish uchun hamroh topadi.", "Места «от 10 долларов за ночь», путешественники находят попутчиков на такси."),
 E("'There is no Wi-Fi… it is a real escape.'", "'Wi-Fi yo‘q… haqiqiy dam olish.'", "«Wi-Fi нет… настоящий побег»."),
 E("Meeting rooms by the hour, a large desk and fast internet in every room.", "Soatbay majlis xonalari, har xonada katta stol va tez internet.", "Переговорные на час, большой стол и быстрый интернет в каждом номере."),
 E("Guests join a pottery class and make their own bowl.", "Mehmonlar kulolchilik darsiga qatnashib, o‘z kosasini yasaydi.", "Гости посещают урок гончарства и делают свою миску."),
 E("Family apartments with a playground, free cots, and cheaper weekly prices.", "Bolalar maydonchasi, bepul beshik va arzonroq haftalik narx.", "Детская площадка, бесплатные кроватки, недельные цены дешевле."),
 E("Live music at sunset on the rooftop, with a view of the blue domes.", "Quyosh botishida tomda jonli musiqa va ko‘k gumbazlar manzarasi.", "Живая музыка на закате на крыше и вид на голубые купола."),
]
groups.append({"slug": "m2-r2-where-to-stay-samarkand", "exam_part": "R2", "level": "B1", "title": "Where to stay in Samarkand", "instructions": {"en": INS["R2"]},
 "stimulus": {"texts": [{"number": 7 + i, "title": t, "body": b} for i, (t, b) in enumerate(texts)], "optionsTitle": "Statements", "options": statements},
 "items": [match(7 + i, answers[i], f"Text {7 + i}", why[i]) for i in range(8)]})

# ------------------------------------------------------------------ R3
paras = [
 ("I", "For most of history, people slept when it got dark and woke when it got light. Electric light changed that in little more than a century. Today, surveys in many countries show that teenagers sleep between one and two hours less on school nights than teenagers did fifty years ago."),
 ("II", "Many parents think their children simply choose to stay up late. In fact, during the teenage years the body's internal clock moves later. The hormone that makes us sleepy is released around two hours later than in younger children, so a fifteen-year-old who goes to bed at ten often lies awake for a long time."),
 ("III", "Phones and tablets make the situation worse. The blue light from their screens tells the brain that it is still daytime, and messages and videos keep the mind active. Doctors recommend switching off all screens at least an hour before bed, but very few teenagers do this."),
 ("IV", "The effects of too little sleep are serious. Tired students find it harder to concentrate and remember information, and they are more likely to feel anxious or irritable. Research has also linked short sleep with weaker immunity and a higher risk of accidents, especially for young drivers."),
 ("V", "Some schools have responded by starting lessons later. When a group of schools in one American city moved the start time from 7:30 to 8:30, students slept on average forty minutes longer, attendance improved, and test results rose. Teachers reported that students were more awake in morning classes."),
 ("VI", "Experts agree, however, that school timetables are only part of the answer. Teenagers can help themselves by keeping a regular bedtime, even at weekends, getting daylight in the morning and avoiding caffeine in the afternoon. Small habits, repeated every day, make the biggest difference."),
]
headings = opts(
 "A biological reason",                 # A -> II
 "A change in school hours",            # B -> V
 "Losing sleep over the decades",       # C -> I
 "Why sleep is good for sport",         # D extra
 "Everyday steps students can take",    # E -> VI
 "The price of tiredness",              # F -> IV
 "Technology keeps us awake",           # G -> III
 "How animals sleep",                   # H extra
)
p_ans = ["C", "A", "G", "F", "B", "E"]
p_why = [
 E("Teenagers today sleep one to two hours less than fifty years ago.", "Bugungi o‘smirlar 50 yil oldingidan 1–2 soat kam uxlaydi.", "Сегодняшние подростки спят на 1–2 часа меньше, чем 50 лет назад."),
 E("The body's internal clock moves later; the sleep hormone is released later.", "Organizmning ichki soati kechroqqa suriladi; uyqu gormoni kechroq ajraladi.", "Внутренние часы сдвигаются; гормон сна выделяется позже."),
 E("Phones and blue light tell the brain it is still daytime.", "Telefonlar va ko‘k nur miyaga hali kunduz deb aytadi.", "Телефоны и синий свет «говорят» мозгу, что ещё день."),
 E("The effects of little sleep: poor concentration, anxiety, weaker immunity, accidents.", "Kam uyqu oqibatlari: diqqat pasayishi, xavotir, immunitet zaiflashuvi, baxtsiz hodisalar.", "Последствия недосыпа: плохая концентрация, тревожность, слабый иммунитет, аварии."),
 E("Schools moved the start time from 7:30 to 8:30.", "Maktablar dars boshlanishini 7:30 dan 8:30 ga ko‘chirdi.", "Школы перенесли начало уроков с 7:30 на 8:30."),
 E("Regular bedtime, morning daylight, no afternoon caffeine: small daily habits.", "Muntazam uyqu vaqti, ertalabki yorug‘lik, kunduzi kofeinsiz: kichik kundalik odatlar.", "Режим сна, утренний свет, без кофеина днём: маленькие ежедневные привычки."),
]
groups.append({"slug": "m2-r3-teenagers-and-sleep", "exam_part": "R3", "level": "B2", "title": "Why teenagers need more sleep", "instructions": {"en": INS["R3"]},
 "stimulus": {"title": "Why teenagers need more sleep", "paragraphs": [{"label": l, "text": t} for l, t in paras], "optionsTitle": "List of headings", "options": headings},
 "items": [match(15 + i, p_ans[i], f"Paragraph {paras[i][0]}", p_why[i]) for i in range(6)]})

# ------------------------------------------------------------------ R4
r4 = ("Dilnoza Karimova was nineteen and studying economics when she noticed a problem in her neighbourhood in Fergana. Every week, the small bakeries on her street threw away bags of bread that had not been sold, while just a few kilometres away, families in the newer districts struggled to pay for food. 'It seemed crazy,' she remembers. 'The bread was good. It was just a day old.'\n\n"
 "Her first idea was simple. With two friends, she collected the unsold bread every evening on bicycles and took it to a community centre, where families could pick it up for free. The bakers were happy to help, although at first some of them were worried that people would stop buying fresh bread if they could get yesterday's for nothing. That never happened.\n\n"
 "Within a year, the project had grown from three bakeries to forty, and bicycles were no longer enough. Dilnoza wrote a short programme that let bakers record in the evening how much bread they had left, so that volunteers could plan their routes. A local car dealer lent the group a small van. 'The technology was very basic,' she says, 'but it saved us hours every night.'\n\n"
 "Not everything went smoothly. In the second winter, when roads were icy, the van broke down twice, and for three weeks the volunteers went back to carrying bread on foot. Several of them left, and Dilnoza admits she thought about giving up. What kept her going, she says, were the notes that children at the community centre left for the volunteers, thanking them in brightly coloured pencil.\n\n"
 "Today the project, now called Non Bor ('There is bread'), works in three cities and has started collecting fruit and vegetables from markets too. Dilnoza graduated last summer and has turned down two job offers from banks to run it full-time. She believes the idea could work anywhere. 'You don't need a big budget,' she says. 'You need people who notice what is being wasted, and who are not too embarrassed to ask for it.'")
groups.append({"slug": "m2-r4-bread-project", "exam_part": "R4", "level": "B2", "title": "Nothing goes to waste", "instructions": {"en": INS["R4"]},
 "stimulus": {"title": "Nothing goes to waste", "passage": r4, "sections": R4_SECTIONS},
 "items": [
  mq(21, "B", "What gave Dilnoza the idea for the project?", ["She worked part-time in a bakery.", "She saw good food being thrown away near people who needed it.", "Her economics teacher gave the class a project.", "Her own family could not afford bread."], E("Bakeries threw away unsold bread 'while… families… struggled to pay for food'.", "Novvoyxonalar sotilmagan nonni tashlardi, holbuki oilalar ovqat uchun pul topishga qiynalardi.", "Пекарни выбрасывали непроданный хлеб, «а семьи… с трудом платили за еду».")),
  mq(22, "D", "At the start, some bakers were worried that", ["the bread would be too old to eat.", "volunteers would not come every evening.", "the community centre was too far away.", "free bread would reduce their sales."], E("They worried 'people would stop buying fresh bread if they could get yesterday's for nothing'.", "Ular 'odamlar kechagi nonni tekin olsa, yangi non sotib olmay qo‘yadi' deb xavotirlangan.", "Они боялись, что «люди перестанут покупать свежий хлеб, если вчерашний будет бесплатным».")),
  mq(23, "A", "Dilnoza's computer programme helped the group to", ["organise the volunteers' routes.", "sell bread to new customers.", "find a car dealer.", "pay the volunteers."], E("Bakers recorded leftover bread 'so that volunteers could plan their routes'.", "Novvoylar qolgan nonni yozib qo‘ygan, 'shunda ko‘ngillilar yo‘nalishini rejalashtira olgan'.", "Пекари записывали остатки, «чтобы волонтёры могли планировать маршруты».")),
  mq(24, "C", "What does Dilnoza say is most important for a project like hers?", ["a large amount of money", "modern technology", "people who notice waste and ask for help", "support from banks"], E("'You need people who notice what is being wasted, and who are not too embarrassed to ask for it.'", "'Nimalar isrof bo‘layotganini sezadigan va so‘rashdan uyalmaydigan odamlar kerak.'", "«Нужны люди, которые замечают, что пропадает, и не стесняются об этом попросить».")),
  tf(25, "B", "Dilnoza started the project on her own.", E("False: she started it 'with two friends'.", "Noto‘g‘ri: u 'ikki do‘sti bilan' boshlagan.", "Неверно: она начала «с двумя друзьями».")),
  tf(26, "A", "The bakers' fears about losing customers turned out to be wrong.", E("True: 'That never happened.'", "To‘g‘ri: 'Bunday bo‘lmadi.'", "Верно: «Этого так и не случилось».")),
  tf(27, "C", "The car dealer later became a volunteer himself.", E("No information: the text only says he lent a van.", "Ma’lumot yo‘q: faqat furgon bergani aytilgan.", "Нет информации: сказано лишь, что он одолжил фургон.")),
  tf(28, "B", "All the volunteers stayed with the project during the difficult winter.", E("False: 'Several of them left.'", "Noto‘g‘ri: 'Ulardan bir nechtasi ketdi.'", "Неверно: «Несколько из них ушли».")),
  tf(29, "A", "Dilnoza has refused jobs in banking in order to work on the project.", E("True: she 'has turned down two job offers from banks to run it full-time'.", "To‘g‘ri: u loyihani boshqarish uchun 'banklardan ikki ish taklifini rad etgan'.", "Верно: она «отказалась от двух предложений банков», чтобы заниматься проектом.")),
 ]})

# ------------------------------------------------------------------ R5
r5 = ("In 1993 a psychologist named Anders Ericsson published a study of violin students in Berlin. The best performers, he found, had practised for around 10,000 hours by the age of twenty, while those who were merely good had practised considerably less. Years later, the figure was popularised in a best-selling book, and the so-called '10,000-hour rule' became one of the most widely repeated ideas about success: talent, it seemed, was largely a matter of time spent practising.\n\n"
 "Ericsson himself was frustrated by this interpretation. The number, he pointed out, was an average, not a threshold; some of the violinists had practised far more, others far less. More importantly, his research concerned not just any practice but what he called 'deliberate practice': focused, effortful work on specific weaknesses, usually guided by a teacher and accompanied by immediate feedback. Playing pieces one already knows, however many hours it takes, does not qualify.\n\n"
 "Subsequent research has complicated the picture further. A large analysis published in 2014 combined the results of 88 studies and found that deliberate practice explained about 26 percent of the differences in performance in games such as chess, 21 percent in music and 18 percent in sports. In education and professions the figure was below 5 percent. Practice clearly matters, the authors concluded, but it is far from the whole story.\n\n"
 "What else matters? Researchers point to factors such as the age at which training begins, working memory, personality and, in sport, physical characteristics that no amount of practice can change. Opportunity also plays a role: a gifted child who never has access to a piano or a chessboard will not become a pianist or a grandmaster.\n\n"
 "None of this means that effort is pointless. For most of us, the goal is not to become the best in the world but to become noticeably better than we are, and here the principles of deliberate practice remain valuable. The lesson of the research is perhaps less exciting than the original rule, but more useful: it is not simply how long you practise that counts, but how.")
groups.append({"slug": "m2-r5-ten-thousand-hours", "exam_part": "R5", "level": "C1", "title": "The 10,000-hour myth", "instructions": {"en": INS["R5"]},
 "stimulus": {"title": "The 10,000-hour myth", "passage": r5, "sections": R5_SECTIONS},
 "items": [
  gap(30, ["violin"], E("Ericsson studied 'violin students in Berlin'.", "Ericsson 'Berlindagi violin talabalarini' o‘rgangan.", "Эрикссон изучал «студентов-скрипачей (violin) в Берлине»."), "ONE WORD and/or A NUMBER", "Ericsson's original study was based on (30) ________ students in Berlin."),
  gap(31, ["feedback"], E("Deliberate practice is 'accompanied by immediate feedback'.", "Maqsadli mashq 'darhol feedback bilan' birga keladi.", "Целенаправленная практика сопровождается «немедленной feedback»."), "ONE WORD and/or A NUMBER", "Deliberate practice usually includes a teacher and immediate (31) ________."),
  gap(32, ["88", "eighty-eight"], E("The 2014 analysis 'combined the results of 88 studies'.", "2014-yilgi tahlil '88 ta tadqiqot natijalarini' birlashtirgan.", "Анализ 2014 года «объединил результаты 88 исследований»."), "ONE WORD and/or A NUMBER", "The 2014 analysis looked at the results of (32) ________ different studies."),
  gap(33, ["music"], E("Practice explained 21 percent of differences in music.", "Musiqada mashq farqlarning 21 foizini tushuntirgan.", "В музыке практика объясняла 21 процент различий."), "ONE WORD and/or A NUMBER", "Practice explained a larger share of performance differences in chess than in (33) ________ or sports."),
  mq(34, "B", "Why was Ericsson frustrated with the '10,000-hour rule'?", ["He thought the number should be higher.", "It misrepresented both the number and the type of practice he studied.", "The book did not mention his name.", "He believed talent was more important than practice."], E("He said the number was an average, not a threshold, and that his research concerned 'deliberate practice', not any practice.", "U son o‘rtacha ekanini va tadqiqot har qanday emas, 'deliberate practice' haqida ekanini aytgan.", "Он указывал, что число – среднее, а не порог, и что речь шла о «deliberate practice», а не любой практике.")),
  mq(35, "D", "What is the writer's main conclusion?", ["Practice is a waste of time for most people.", "Only people with natural talent can improve.", "The 10,000-hour rule is basically correct.", "The quality of practice matters more than the amount."], E("'It is not simply how long you practise that counts, but how.'", "'Qancha vaqt emas, qanday mashq qilish muhim.'", "«Важно не только сколько вы тренируетесь, но и как».")),
 ]})

write("r1-r5-mock-02.json", "CEFR75.uz original. Reading paper for Mock 2 (kept out of practice).", "mock", groups)
