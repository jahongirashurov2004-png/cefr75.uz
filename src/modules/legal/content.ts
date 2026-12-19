import type { Locale } from "@/i18n/config";

/** Version shown on the pages and stored with each sign-up consent (consent_records.policy_version). */
export const POLICY_VERSION = "2026-12-19";

export type LegalDoc = { title: string; updated: string; intro: string; sections: { h: string; p: string[] }[] };

const privacy: Record<Locale, LegalDoc> = {
  uz: {
    title: "Maxfiylik siyosati",
    updated: "Kuchga kirgan sana: 2026-yil 19-dekabr (beta versiya)",
    intro: "CEFR75.uz — Multilevel CEFR imtihoniga tayyorlanish uchun onlayn platforma. Ushbu sahifa qaysi shaxsiy ma’lumotlaringizni yig‘ishimiz, ulardan nima uchun foydalanishimiz va ularni qanday himoya qilishimizni tushuntiradi.",
    sections: [
      { h: "1. Qanday ma’lumotlarni yig‘amiz", p: [
        "Hisob ma’lumotlari: ism-familiya, elektron pochta, tug‘ilgan yil va interfeys tili. Parolingiz faqat shifrlangan (hash) ko‘rinishda saqlanadi — biz uni ko‘ra olmaymiz.",
        "16 yoshgacha bo‘lgan o‘quvchilar uchun: ota-ona yoki vasiyning elektron pochtasi va ularning roziligi haqidagi yozuv.",
        "O‘quv faoliyati: javoblaringiz, ballar, mock imtihon natijalari, lug‘at takrorlash tarixi, Writing matnlari va Speaking audio yozuvlari, o‘qituvchi baholari va izohlari.",
        "Siz yuborgan fikr-mulohazalar va ular yuborilgan sahifa manzili.",
      ]},
      { h: "2. Ma’lumotlardan nima uchun foydalanamiz", p: [
        "Hisobingizni yuritish, mashqlar va mock imtihonlarni tekshirish, natijalaringiz va taraqqiyotingizni ko‘rsatish.",
        "O‘qituvchingiz (agar siz uning guruhida bo‘lsangiz) yoki platforma administratori Writing va Speaking ishlaringizni baholashi uchun.",
        "Xatolarni tuzatish va platformani yaxshilash uchun. Biz ma’lumotlaringizni sotmaymiz va reklama uchun ishlatmaymiz.",
      ]},
      { h: "3. Kim ko‘ra oladi", p: [
        "Siz o‘z ma’lumotlaringizni ko‘rasiz. O‘qituvchi faqat o‘z guruhidagi o‘quvchilarning natijalari va ishlarini ko‘radi. Platforma administratori platformani boshqarish va baholash uchun kirish huquqiga ega.",
        "Imtihon javoblari kaliti brauzeringizga yuborilmaydi; har bir jadvalda qatorlar darajasidagi xavfsizlik (RLS) qo‘llaniladi.",
      ]},
      { h: "4. Xizmat ko‘rsatuvchilar va ma’lumotlar qayerda saqlanadi", p: [
        "Ma’lumotlar bazasi va fayllar Supabase’da, Yevropa Ittifoqidagi serverda (Frankfurt, Germaniya) saqlanadi. Sayt Vercel orqali ishlaydi. Bu kompaniyalar ma’lumotlarni faqat bizning topshirig‘imiz bilan qayta ishlaydi.",
        "Biz biometrik yoki genetik ma’lumot yig‘maymiz. Speaking yozuvlari faqat nutqingizni baholash uchun ishlatiladi, shaxsni aniqlash uchun emas.",
        "Kelajakda to‘lovlar Click va Payme orqali amalga oshiriladi; karta ma’lumotlaringiz bizga emas, to‘g‘ridan-to‘g‘ri ularga kiritiladi.",
      ]},
      { h: "5. Saqlash muddati", p: [
        "Ma’lumotlaringiz hisobingiz faol bo‘lgan davrda saqlanadi. Hisobni o‘chirishni so‘rasangiz, shaxsiy ma’lumotlaringiz va yozuvlaringiz 30 kun ichida o‘chiriladi; faqat qonun talab qiladigan yozuvlar (masalan, to‘lov hujjatlari) saqlanib qolishi mumkin.",
      ]},
      { h: "6. Huquqlaringiz", p: [
        "Siz ma’lumotlaringizni ko‘rish, tuzatish, nusxasini olish, o‘chirish va roziligingizni qaytarib olishni so‘rashingiz mumkin. Buning uchun saytdagi «Fikr bildirish» tugmasi orqali yozing — so‘rovingizga 30 kun ichida javob beramiz.",
      ]},
      { h: "7. Bolalar", p: [
        "16 yoshgacha bo‘lgan o‘quvchining hisobi ota-ona yoki vasiy roziligini elektron pochta orqali tasdiqlaguncha faollashmaydi. Ota-ona istalgan vaqtda farzandining ma’lumotlarini o‘chirishni so‘rashi mumkin.",
      ]},
      { h: "8. O‘zgarishlar", p: [
        "Platforma hozir beta bosqichida. Siyosat o‘zgarsa, yangi sanani ushbu sahifada ko‘rsatamiz va muhim o‘zgarishlar haqida saytda xabar beramiz.",
      ]},
    ],
  },
  ru: {
    title: "Политика конфиденциальности",
    updated: "Действует с 19 декабря 2026 г. (бета-версия)",
    intro: "CEFR75.uz — онлайн-платформа для подготовки к экзамену Multilevel CEFR. Здесь объясняется, какие персональные данные мы собираем, зачем мы их используем и как защищаем.",
    sections: [
      { h: "1. Какие данные мы собираем", p: [
        "Данные аккаунта: имя и фамилия, электронная почта, год рождения и язык интерфейса. Пароль хранится только в зашифрованном (хешированном) виде — мы его не видим.",
        "Для учеников младше 16 лет: электронная почта родителя или опекуна и запись об их согласии.",
        "Учебная активность: ваши ответы, баллы, результаты пробных экзаменов, история повторения слов, тексты Writing и аудиозаписи Speaking, оценки и комментарии учителя.",
        "Отправленные вами отзывы и адрес страницы, с которой они отправлены.",
      ]},
      { h: "2. Зачем мы используем данные", p: [
        "Чтобы вести ваш аккаунт, проверять упражнения и пробные экзамены, показывать результаты и прогресс.",
        "Чтобы ваш учитель (если вы в его группе) или администратор платформы мог оценить ваши работы Writing и Speaking.",
        "Чтобы исправлять ошибки и улучшать платформу. Мы не продаём ваши данные и не используем их для рекламы.",
      ]},
      { h: "3. Кто может видеть данные", p: [
        "Вы видите свои данные. Учитель видит результаты и работы только учеников своих групп. Администратор платформы имеет доступ для управления платформой и проверки работ.",
        "Ключи ответов к экзаменам не передаются в ваш браузер; для каждой таблицы действует защита на уровне строк (RLS).",
      ]},
      { h: "4. Поставщики услуг и место хранения", p: [
        "База данных и файлы хранятся в Supabase на сервере в Европейском союзе (Франкфурт, Германия). Сайт работает на Vercel. Эти компании обрабатывают данные только по нашему поручению.",
        "Мы не собираем биометрические или генетические данные. Записи Speaking используются только для оценки вашей речи, а не для идентификации личности.",
        "В будущем оплата будет проходить через Click и Payme; данные карты вводятся напрямую у них, а не у нас.",
      ]},
      { h: "5. Срок хранения", p: [
        "Данные хранятся, пока ваш аккаунт активен. Если вы попросите удалить аккаунт, персональные данные и записи будут удалены в течение 30 дней; сохраняются только записи, которые требует закон (например, платёжные документы).",
      ]},
      { h: "6. Ваши права", p: [
        "Вы можете запросить доступ к своим данным, их исправление, копию, удаление или отозвать согласие. Напишите через кнопку «Отзыв» на сайте — мы ответим в течение 30 дней.",
      ]},
      { h: "7. Дети", p: [
        "Аккаунт ученика младше 16 лет не активируется, пока родитель или опекун не подтвердит согласие по электронной почте. Родитель может в любой момент попросить удалить данные ребёнка.",
      ]},
      { h: "8. Изменения", p: [
        "Платформа сейчас в бета-версии. Если политика изменится, мы укажем новую дату на этой странице и сообщим о важных изменениях на сайте.",
      ]},
    ],
  },
  en: {
    title: "Privacy policy",
    updated: "Effective 19 December 2026 (beta version)",
    intro: "CEFR75.uz is an online platform for preparing for the Multilevel CEFR exam. This page explains what personal data we collect, why we use it and how we protect it.",
    sections: [
      { h: "1. What we collect", p: [
        "Account data: full name, email address, year of birth and interface language. Your password is stored only in hashed form — we cannot see it.",
        "For students under 16: a parent's or guardian's email address and a record of their consent.",
        "Learning activity: your answers, scores, mock exam results, word review history, Writing texts and Speaking recordings, and teachers' marks and comments.",
        "Feedback you send, and the address of the page you sent it from.",
      ]},
      { h: "2. Why we use it", p: [
        "To run your account, check practice and mock exams, and show your results and progress.",
        "So that your teacher (if you are in their group) or the platform administrator can mark your Writing and Speaking.",
        "To fix problems and improve the platform. We do not sell your data or use it for advertising.",
      ]},
      { h: "3. Who can see it", p: [
        "You see your own data. A teacher sees results and work only for students in their own groups. The platform administrator has access to run the platform and mark work.",
        "Exam answer keys are never sent to your browser, and row-level security protects every table.",
      ]},
      { h: "4. Service providers and where data is stored", p: [
        "The database and files are stored with Supabase on a server in the European Union (Frankfurt, Germany). The website runs on Vercel. These companies process data only on our instructions.",
        "We do not collect biometric or genetic data. Speaking recordings are used only to assess your speaking, not to identify you.",
        "When payments are introduced, they will go through Click and Payme; you enter card details with them directly, not with us.",
      ]},
      { h: "5. How long we keep it", p: [
        "We keep your data while your account is active. If you ask us to delete your account, your personal data and recordings are deleted within 30 days; only records the law requires (such as payment documents) may be kept.",
      ]},
      { h: "6. Your rights", p: [
        "You can ask to see, correct, get a copy of or delete your data, or withdraw your consent. Write to us with the Feedback button on the site — we reply within 30 days.",
      ]},
      { h: "7. Children", p: [
        "An account for a student under 16 is not activated until a parent or guardian confirms consent by email. A parent can ask us to delete their child's data at any time.",
      ]},
      { h: "8. Changes", p: [
        "The platform is in beta. If this policy changes, we will show the new date on this page and announce important changes on the site.",
      ]},
    ],
  },
};

const terms: Record<Locale, LegalDoc> = {
  uz: {
    title: "Foydalanish shartlari",
    updated: "Kuchga kirgan sana: 2026-yil 19-dekabr (beta versiya)",
    intro: "CEFR75.uz’dan foydalanish orqali siz quyidagi shartlarga rozilik bildirasiz.",
    sections: [
      { h: "1. Platforma haqida", p: [
        "CEFR75.uz — mustaqil tayyorgarlik platformasi. U Bilim va malakalarni baholash agentligi (UZBMB) yoki rasmiy Multilevel imtihoni bilan bog‘liq emas. Barcha mashqlar va mock imtihonlar platforma tomonidan yaratilgan original materiallardir.",
        "Platformadagi ballar va darajalar rasmiy imtihon natijasining taxminiy bahosi hisoblanadi va rasmiy natijani kafolatlamaydi.",
      ]},
      { h: "2. Beta bosqichi", p: [
        "Platforma hozir sinov (beta) bosqichida: ro‘yxatdan o‘tish vaqtincha taklif kodi bilan cheklanishi, ayrim bo‘limlar o‘zgarishi yoki vaqtincha ishlamasligi mumkin. Xatolarni «Fikr bildirish» tugmasi orqali xabar qilishingizni so‘raymiz.",
      ]},
      { h: "3. Hisob", p: [
        "To‘g‘ri ma’lumot kiriting va parolingizni boshqalarga bermang. Bitta hisobdan faqat bir kishi foydalanadi. 16 yoshgacha bo‘lgan o‘quvchilar ota-ona yoki vasiy roziligi bilan ro‘yxatdan o‘tadi.",
      ]},
      { h: "4. Ruxsat etilmagan harakatlar", p: [
        "Platforma materiallarini nusxalash, tarqatish yoki sotish; javob kalitlarini olishga yoki tizimni buzishga urinish; boshqa foydalanuvchilarni haqorat qilish yoki ularning ma’lumotlariga kirishga urinish taqiqlanadi. Bunday holatlarda hisob bloklanishi mumkin.",
      ]},
      { h: "5. Kontent", p: [
        "Platformadagi matnlar, savollar, audio va dizayn CEFR75.uz’ga tegishli. Siz yozgan matnlar va yozuvlar sizniki bo‘lib qoladi; ularni baholash va sizga natija ko‘rsatish uchun foydalanishimizga ruxsat berasiz.",
      ]},
      { h: "6. To‘lovlar", p: [
        "Beta bosqichida platforma bepul. Pullik tariflar joriy etilganda narxlar va shartlar to‘lovdan oldin aniq ko‘rsatiladi.",
      ]},
      { h: "7. Javobgarlik", p: [
        "Biz platformaning to‘g‘ri ishlashi uchun harakat qilamiz, lekin uzluksiz ishlashini va imtihonda ma’lum natija olishingizni kafolatlay olmaymiz.",
      ]},
      { h: "8. O‘zgarishlar va qonunchilik", p: [
        "Shartlar o‘zgarsa, yangi sanani shu sahifada ko‘rsatamiz. Ushbu shartlarga O‘zbekiston Respublikasi qonunchiligi qo‘llaniladi.",
      ]},
    ],
  },
  ru: {
    title: "Условия использования",
    updated: "Действуют с 19 декабря 2026 г. (бета-версия)",
    intro: "Пользуясь CEFR75.uz, вы соглашаетесь с этими условиями.",
    sections: [
      { h: "1. О платформе", p: [
        "CEFR75.uz — независимая платформа для подготовки. Она не связана с Агентством по оценке знаний и навыков (UZBMB) или официальным экзаменом Multilevel. Все упражнения и пробные экзамены — оригинальные материалы платформы.",
        "Баллы и уровни на платформе — это примерная оценка результата официального экзамена, а не гарантия.",
      ]},
      { h: "2. Бета-версия", p: [
        "Платформа сейчас в тестовом (бета) режиме: регистрация может временно быть только по коду приглашения, отдельные разделы могут меняться или временно не работать. Пожалуйста, сообщайте об ошибках через кнопку «Отзыв».",
      ]},
      { h: "3. Аккаунт", p: [
        "Указывайте верные данные и никому не передавайте пароль. Одним аккаунтом пользуется один человек. Ученики младше 16 лет регистрируются с согласия родителя или опекуна.",
      ]},
      { h: "4. Что запрещено", p: [
        "Копировать, распространять или продавать материалы платформы; пытаться получить ключи ответов или взломать систему; оскорблять других пользователей или пытаться получить доступ к их данным. В таких случаях аккаунт может быть заблокирован.",
      ]},
      { h: "5. Контент", p: [
        "Тексты, вопросы, аудио и дизайн платформы принадлежат CEFR75.uz. Ваши тексты и записи остаются вашими; вы разрешаете нам использовать их для проверки и показа вам результатов.",
      ]},
      { h: "6. Оплата", p: [
        "В бета-версии платформа бесплатна. Когда появятся платные тарифы, цены и условия будут чётко указаны до оплаты.",
      ]},
      { h: "7. Ответственность", p: [
        "Мы стараемся, чтобы платформа работала правильно, но не можем гарантировать её бесперебойную работу или определённый результат на экзамене.",
      ]},
      { h: "8. Изменения и право", p: [
        "При изменении условий мы укажем новую дату на этой странице. К этим условиям применяется законодательство Республики Узбекистан.",
      ]},
    ],
  },
  en: {
    title: "Terms of use",
    updated: "Effective 19 December 2026 (beta version)",
    intro: "By using CEFR75.uz you agree to these terms.",
    sections: [
      { h: "1. About the platform", p: [
        "CEFR75.uz is an independent preparation platform. It is not connected with the Knowledge and Skills Assessment Agency (UZBMB) or the official Multilevel exam. All practice material and mock exams are original material written for the platform.",
        "Scores and levels on the platform are an estimate of an official exam result, not a guarantee.",
      ]},
      { h: "2. Beta", p: [
        "The platform is in a test (beta) phase: sign-up may at times be limited to invite codes, and some sections may change or be temporarily unavailable. Please report problems with the Feedback button.",
      ]},
      { h: "3. Your account", p: [
        "Give correct details and do not share your password. One account is for one person. Students under 16 sign up with a parent's or guardian's consent.",
      ]},
      { h: "4. Not allowed", p: [
        "Copying, sharing or selling the platform's material; trying to obtain answer keys or break into the system; insulting other users or trying to access their data. Accounts may be blocked for this.",
      ]},
      { h: "5. Content", p: [
        "The texts, questions, audio and design of the platform belong to CEFR75.uz. Your own texts and recordings remain yours; you allow us to use them to mark your work and show you results.",
      ]},
      { h: "6. Payments", p: [
        "The platform is free during the beta. When paid plans are introduced, prices and conditions will be shown clearly before you pay.",
      ]},
      { h: "7. Liability", p: [
        "We work to keep the platform running correctly, but we cannot guarantee uninterrupted service or a particular exam result.",
      ]},
      { h: "8. Changes and law", p: [
        "If these terms change, we will show the new date on this page. These terms are governed by the laws of the Republic of Uzbekistan.",
      ]},
    ],
  },
};

export const LEGAL = { privacy, terms };
