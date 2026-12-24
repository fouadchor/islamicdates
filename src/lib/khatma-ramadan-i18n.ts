// نصوص ختمة رمضان بالعربية والإنجليزية والأردية.
//
// `grid` is serialised into the React island, so it holds plain strings with
// {placeholders} only — same rule as khatma-i18n.ts. Dates come from the plan;
// nothing here names a day by hand.
import { type Lang, gMonArr, pick, wdArr } from './data';
import { num } from './khatma-juz';
import { juzDate, juzDay, type RamadanPlan } from './khatma-ramadan';

export interface RamGridT {
  /** «١٧ رمضان · الأربعاء ٢٤ فبراير», one per juz. */
  days: string[];
  /** YYYY-MM-DD per juz, for "today" and the calendar entries. */
  iso: string[];
  untilOne: string; untilTwo: string; untilFew: string; untilMany: string;
  todayH: string;
  todayFree: string; todayDone: string;
  /** Taken but not read yet — "reserved" rather than "being read", weeks before its day. */
  heldCount: string; held: string; heldBy: string;
  tagMine: string;
  modalNote: string;
  mineNote: string;
  confirmLater: string;
  remindGoogle: string; remindFile: string;
  eventTitle: string; eventBody: string;
  shareText: string; shareTextFresh: string;
  sharePrompt: string;
}

export interface RamadanT {
  base: string;
  tagline: string;
  metaTitle: string; metaDesc: string;
  h1: string; intro: string;
  formH: string; defaultTitle: string; formHint: string; submit: string;
  tableH: string; tableP: string; thDay: string; thJuz: string; thRange: string;
  stepsH: string; steps: { t: string; d: string }[];
  notesH: string; notes: string[];
  faqH: string; faq: { q: string; a: string }[];
  otherH: string; otherP: string; otherCta: string;
  /** Group page */
  pageIntro: string; newNote: string;
  /** Links from elsewhere on the site */
  linkShort: string; linkLong: string;
  afterPrayer: string; afterPrayerCta: string;
  grid: RamGridT;
}

export const ramadanKhatmaPath = (lang: Lang) => pick(lang, '/khatma/ramadan/', '/en/khatma/ramadan/', '/ur/khatma/ramadan/');

const gDate = (d: Date, lang: Lang, weekday = true) => {
  const day = `${num(d.getUTCDate(), lang)} ${gMonArr(lang)[d.getUTCMonth()]}`;
  return weekday ? `${wdArr(lang)[d.getUTCDay()]} ${day}` : day;
};

/** «١٧ رمضان»; the last juz of a 29-day Ramadan reads «٢٩ رمضان (أو ٣٠)». */
export function ramadanDay(n: number, plan: RamadanPlan, lang: Lang): string {
  const d = num(juzDay(n, plan), lang);
  if (n > plan.days) {
    return pick(lang, `${d} رمضان (أو ${num(n, lang)})`, `${d} Ramadan (or ${n})`, `${d} رمضان (یا ${num(n, lang)})`);
  }
  return pick(lang, `${d} رمضان`, `${d} Ramadan`, `${d} رمضان`);
}

export function ramadanT(lang: Lang, plan: RamadanPlan): RamadanT {
  const first = new Date(plan.start);
  const gy = first.getUTCFullYear();
  const start = gDate(first, lang);
  const hy = num(plan.hy, lang);
  const short = plan.days === 29;
  const juz = Array.from({ length: 30 }, (_, i) => i + 1);

  const grid: RamGridT = {
    days: juz.map((n) => `${ramadanDay(n, plan, lang)} · ${gDate(juzDate(n, plan), lang)}`),
    iso: juz.map((n) => juzDate(n, plan).toISOString().slice(0, 10)),
    ...pick<Omit<RamGridT, 'days' | 'iso'>>(lang, {
      untilOne: 'غداً أول رمضان. لكل جزء يومه، والأول غداً.',
      untilTwo: 'يبدأ رمضان بعد يومين. خذ يومك من الآن.',
      untilFew: 'يبدأ رمضان بعد {n} أيام. خذ يومك من الآن.',
      untilMany: 'يبدأ رمضان بعد {n} يوماً. خذ يومك من الآن.',
      todayH: 'جزء اليوم: {juz}',
      todayFree: 'لم يأخذه أحد بعد',
      heldCount: '{n} محجوز',
      held: 'محجوز',
      heldBy: 'محجوز باسم {name}',
      todayDone: 'قُرئ، تقبّل الله',
      tagMine: 'هذا جزؤك',
      modalNote: 'يومه: {day}. القراءة تكون باللسان لا بمجرّد النظر. وإن لم تؤكّد قراءته خلال يومين بعد يومه عاد إلى المجموعة ليأخذه غيرك.',
      mineNote: 'أجزاؤك: {list}. بعد قراءة كل جزء اضغط «أتممت القراءة».',
      confirmLater: 'زر «أتممت القراءة» يظهر مع ليلة رمضان.',
      remindGoogle: 'ذكّرني (تقويم Google)',
      remindFile: 'أضف أيامي إلى تقويم هاتفي',
      eventTitle: 'وردك اليوم: {juz} — {title}',
      eventBody: '{from} إلى {to}. بعد القراءة أكّدها هنا: {url}',
      shareText: 'شاركنا في «{title}»: لكل يوم من رمضان جزء وقارئ. بقي {left} من ٣٠، اختر يومك:',
      shareTextFresh: 'شاركنا في «{title}»: لكل يوم من رمضان جزء وقارئ. اختر يومك:',
      sharePrompt: 'أرسل الرابط ليختار كل واحد يومه:',
    }, {
      untilOne: "Ramadan begins tomorrow. Each juz has its day; the first is tomorrow's.",
      untilTwo: 'Ramadan begins in 2 days. Take your day now.',
      untilFew: 'Ramadan begins in {n} days. Take your day now.',
      untilMany: 'Ramadan begins in {n} days. Take your day now.',
      todayH: "Today's juz: {juz}",
      todayFree: 'no one has taken it yet',
      heldCount: '{n} reserved',
      held: 'reserved',
      heldBy: 'reserved by {name}',
      todayDone: 'read, may Allah accept it',
      tagMine: 'This one is yours',
      modalNote: 'Its day: {day}. Recitation is with the tongue, not by looking alone. If you have not confirmed it within two days after its day, it returns to the group for someone else.',
      mineNote: 'Yours: {list}. After reading each one, press "I finished reading".',
      confirmLater: 'The "I finished reading" button appears on the eve of Ramadan.',
      remindGoogle: 'Remind me (Google Calendar)',
      remindFile: "Add my days to my phone's calendar",
      eventTitle: 'Your juz today: {juz} — {title}',
      eventBody: '{from} to {to}. After reading, confirm it here: {url}',
      shareText: 'Join "{title}": every day of Ramadan has a juz and a reader. {left} of 30 still to read. Pick your day:',
      shareTextFresh: 'Join "{title}": every day of Ramadan has a juz and a reader. Pick your day:',
      sharePrompt: 'Send the link so everyone can pick a day:',
    }, {
      untilOne: 'کل یکم رمضان ہے۔ ہر پارے کا اپنا دن ہے، پہلا کل ہے۔',
      untilTwo: 'رمضان شروع ہونے میں ۲ دن باقی ہیں۔ اپنا دن ابھی چن لیں۔',
      untilFew: 'رمضان شروع ہونے میں {n} دن باقی ہیں۔ اپنا دن ابھی چن لیں۔',
      untilMany: 'رمضان شروع ہونے میں {n} دن باقی ہیں۔ اپنا دن ابھی چن لیں۔',
      todayH: 'آج کا پارہ: {juz}',
      todayFree: 'ابھی کسی نے نہیں لیا',
      heldCount: '{n} محفوظ',
      held: 'محفوظ',
      heldBy: '{name} کے نام محفوظ',
      todayDone: 'پڑھا جا چکا، اللہ قبول فرمائے',
      tagMine: 'یہ آپ کا پارہ ہے',
      modalNote: 'اس کا دن: {day}۔ تلاوت زبان سے ہوتی ہے، صرف دیکھنے سے نہیں۔ اگر اس کے دن کے بعد دو دن تک تصدیق نہ ہوئی تو پارہ گروپ کو واپس مل جائے گا۔',
      mineNote: 'آپ کے پارے: {list}۔ ہر پارہ پڑھنے کے بعد «پڑھ لیا» دبائیں۔',
      confirmLater: '«پڑھ لیا» کا بٹن رمضان کی پہلی رات سے ظاہر ہوگا۔',
      remindGoogle: 'یاد دہانی (گوگل کیلنڈر)',
      remindFile: 'میرے دن فون کے کیلنڈر میں شامل کریں',
      eventTitle: 'آج آپ کا پارہ: {juz} — {title}',
      eventBody: '{from} سے {to} تک۔ پڑھنے کے بعد یہاں تصدیق کریں: {url}',
      shareText: '«{title}» میں شریک ہوں: رمضان کے ہر دن کا ایک پارہ اور ایک قاری۔ ۳۰ میں سے {left} باقی ہیں۔ اپنا دن چنیں:',
      shareTextFresh: '«{title}» میں شریک ہوں: رمضان کے ہر دن کا ایک پارہ اور ایک قاری۔ اپنا دن چنیں:',
      sharePrompt: 'لنک بھیجیں تاکہ ہر فرد اپنا دن چن لے:',
    }),
  };

  return pick<RamadanT>(lang, {
    base: '/khatma/ramadan/',
    tagline: 'ختمة رمضان',
    metaTitle: `ختمة رمضان ${gy}: جدول جزء لكل يوم ورابط للعائلة`,
    metaDesc: `جدول ختم القرآن في رمضان ${plan.hy} هـ: جزء لكل يوم مع التاريخ الميلادي. أنشئ ختمة لعائلتك برابط واحد، وكل واحد يختار يومه. بلا تسجيل.`,
    h1: `ختمة رمضان ${hy}: جزء لكل يوم`,
    intro: `لكل يوم من رمضان جزء، ولكل جزء قارئ من أهلك أو أصحابك. أنشئ الختمة الآن وأرسل رابطها، وكل واحد يختار يومه قبل أن يبدأ الشهر. أول رمضان ${start} وفق تقويم أم القرى.`,
    formH: 'أنشئ ختمة رمضان',
    defaultTitle: `ختمة رمضان ${hy}`,
    formHint: 'يمكنك كتابة اسم العائلة أو المجموعة. بلا حساب ولا رقم هاتف.',
    submit: 'إنشاء ختمة رمضان',
    tableH: `جدول ختم القرآن في رمضان ${hy}`,
    tableP: short
      ? 'رمضان هذا العام ٢٩ يوماً في تقويم أم القرى، فيجتمع الجزآن الأخيران في آخر يوم. وإن أتمّ الشهر ثلاثين في بلدك فالجزء الثلاثون ليومه الثلاثين.'
      : 'رمضان هذا العام ٣٠ يوماً في تقويم أم القرى، فلكل يوم جزء. وإن كان الشهر ٢٩ يوماً في بلدك فاقرأوا الجزأين الأخيرين في آخر يوم.',
    thDay: 'اليوم', thJuz: 'الجزء', thRange: 'من … إلى',
    stepsH: 'كيف تعمل؟',
    steps: [
      { t: 'أنشئ الختمة وأرسل رابطها', d: 'رابط واحد لمجموعة العائلة أو الأصدقاء، ينشأ فوراً.' },
      { t: 'كل واحد يختار يومه', d: 'يوم واحد أو عدة أيام. إن كنتم خمسة فلكل واحد ستة أجزاء.' },
      { t: 'أضف يومك إلى تقويمك', d: 'بزرّ واحد يصير جزؤك موعداً في تقويم هاتفك، فلا تنساه.' },
      { t: 'اقرأ وأكّد', d: 'بعد القراءة اضغط «أتممت القراءة». والجزء الذي يمرّ على يومه يومان بلا تأكيد يعود للمجموعة.' },
    ],
    notesH: 'قبل أن تبدأوا',
    notes: [
      'توزيع الأجزاء على الأيام تنظيم يعين على القراءة، وليس لجزء بعينه فضل في يوم بعينه.',
      'من قرأ جزأه فله أجر ما قرأ، ولا يُعدّ أنه ختم القرآن وحده.',
      'إن بدأ رمضان في بلدكم بعد أم القرى بيوم فاقرأوا على حساب بلدكم، والمهلة تتّسع لذلك.',
    ],
    faqH: 'أسئلة شائعة',
    faq: [
      { q: 'كم صفحة أقرأ يومياً لأختم القرآن في رمضان؟', a: 'الجزء نحو عشرين صفحة في مصحف المدينة، فمن قرأ أربع صفحات بعد كل صلاة من الصلوات الخمس أتمّ جزءاً في يومه.' },
      { q: 'رمضان ٢٩ يوماً والأجزاء ثلاثون، فكيف؟', a: 'يُقرأ الجزآن التاسع والعشرون والثلاثون في اليوم الأخير، أو يُقدَّم أحدهما على يومه.' },
      { q: 'هل أستطيع أخذ جزئي من الآن؟', a: 'نعم. يبقى الجزء محجوزاً لك إلى أن يمرّ يومه ويومان بعده، مهما كان وقت حجزك.' },
      { q: 'فاتني يومي، ماذا أفعل؟', a: 'اقرأه خلال اليومين التاليين وأكّده. فإن تعذّر فأرجعه بزرّ «إرجاع الجزء» ليأخذه غيرك.' },
      { q: 'ما أصل العناية بالقرآن في رمضان؟', a: 'قال تعالى: ﴿شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ﴾ [البقرة: ١٨٥]. وفي الصحيحين أن جبريل كان يلقى النبي ﷺ في كل ليلة من رمضان فيدارسه القرآن.' },
    ],
    otherH: 'ختمة بلا مواعيد',
    otherP: 'إن أردتم ختمة تكتمل في أيام، بلا يوم محدد لكل جزء، فهذه صفحتها:',
    otherCta: 'ختمة قرآن جماعية',
    pageIntro: 'لكل جزء يومه من رمضان. اختر يومك فيُحجز لك، ثم اقرأ جزأك في يومه بلسانك وأكّد إتمامه.',
    newNote: 'أرسل رابط هذه الصفحة إلى مجموعتكم ليختار كل واحد يومه. واحتفظ به عندك، فهو طريقك الوحيد للعودة إليها.',
    linkShort: 'ختمة رمضان مع العائلة',
    linkLong: 'ختمة رمضان: جزء لكل يوم',
    afterPrayer: 'رمضان شهر القرآن. اقرأوه معاً، جزءاً لكل يوم.',
    afterPrayerCta: 'ابدأ ختمة رمضان مع أهلك',
    grid,
  }, {
    base: '/en/khatma/ramadan/',
    tagline: 'Ramadan khatma',
    metaTitle: `Ramadan Khatma ${gy}: One Juz a Day Schedule for Groups`,
    metaDesc: `Quran schedule for Ramadan ${gy}: one juz a day with dates. Start a family khatma with one link, and everyone picks a day. Free, no sign-up.`,
    h1: `Ramadan ${gy} khatma: one juz a day`,
    intro: `Every day of Ramadan has a juz, and every juz a reader from your family or friends. Create the khatma now, send its link, and let everyone pick a day before the month begins. 1 Ramadan is ${start} by the Umm al-Qura calendar.`,
    formH: 'Start a Ramadan khatma',
    defaultTitle: `Ramadan ${gy} khatma`,
    formHint: 'You can put your family or group name here. No account, no phone number.',
    submit: 'Create the Ramadan khatma',
    tableH: `Quran reading schedule for Ramadan ${gy}`,
    tableP: short
      ? "Ramadan has 29 days this year in the Umm al-Qura calendar, so the last two juz' share the last day. If the month runs to 30 days where you live, juz 30 belongs to day 30."
      : "Ramadan has 30 days this year in the Umm al-Qura calendar, so every day has one juz. If the month is 29 days where you live, read the last two juz' on the last day.",
    thDay: 'Day', thJuz: 'Juz', thRange: 'From … to',
    stepsH: 'How it works',
    steps: [
      { t: 'Create it and send the link', d: 'One link for the family or friends group, ready at once.' },
      { t: 'Everyone picks a day', d: "One day or several. If there are five of you, that is six juz' each." },
      { t: 'Put your day in your calendar', d: "One button turns your juz into an entry in your phone's calendar, so it is not forgotten." },
      { t: 'Read, then confirm', d: 'After reading, press "I finished reading". A juz left unconfirmed two days after its day returns to the group.' },
    ],
    notesH: 'Before you begin',
    notes: [
      'Spreading the juz\' over the days is only a way to keep going; no juz has a special merit on a particular day.',
      "Each reader is rewarded for what they read. Reading one juz is not completing the whole Qur'an.",
      'If Ramadan begins a day after Umm al-Qura where you live, follow your own country. The two extra days allow for it.',
    ],
    faqH: 'Common questions',
    faq: [
      { q: "How many pages a day to finish the Qur'an in Ramadan?", a: 'A juz is about twenty pages in the Madinah mushaf. Four pages after each of the five prayers completes one juz a day.' },
      { q: "Ramadan has 29 days and there are thirty juz'. What then?", a: "Read juz 29 and juz 30 on the last day, or read one of them ahead of its day." },
      { q: 'Can I take my juz now?', a: 'Yes. It stays reserved for you until its day and two more days have passed, however early you took it.' },
      { q: 'I missed my day. What should I do?', a: 'Read it within the next two days and confirm it. If you cannot, press "Return this juz" so someone else can take it.' },
      { q: "Why is Ramadan the month of the Qur'an?", a: "Allah says that Ramadan is the month in which the Qur'an was sent down (2:185). In al-Bukhari and Muslim, Jibril used to meet the Prophet ﷺ every night of Ramadan and study the Qur'an with him." },
    ],
    otherH: 'A khatma without dates',
    otherP: 'For a khatma finished in a few days, with no fixed day for each juz, use this page:',
    otherCta: "Group Qur'an khatma",
    pageIntro: 'Every juz has its day of Ramadan. Pick your day and it is reserved for you, then read your juz aloud on its day and confirm it.',
    newNote: 'Send this page\'s link to your group so everyone can pick a day. Keep it too: it is your only way back to this khatma.',
    linkShort: 'Family Ramadan khatma',
    linkLong: 'Ramadan khatma: one juz a day',
    afterPrayer: "Ramadan is the month of the Qur'an. Read it together, one juz a day.",
    afterPrayerCta: 'Start a Ramadan khatma with your family',
    grid,
  }, {
    base: '/ur/khatma/ramadan/',
    tagline: 'رمضان کا ختم',
    metaTitle: `رمضان ${gy} ختمِ قرآن: روزانہ ایک پارہ، جدول اور لنک`,
    metaDesc: `رمضان ${gy} میں ختمِ قرآن کا جدول: ہر دن ایک پارہ، تاریخ کے ساتھ۔ ایک لنک سے گھر والوں کا ختم بنائیں اور ہر فرد اپنا دن چنے۔ بغیر رجسٹریشن۔`,
    h1: `رمضان ${hy} کا ختم: ہر دن ایک پارہ`,
    intro: `رمضان کے ہر دن کا ایک پارہ، اور ہر پارے کا ایک قاری آپ کے گھر والوں یا دوستوں میں سے۔ ابھی ختم بنائیں، لنک بھیجیں، اور مہینہ شروع ہونے سے پہلے ہر فرد اپنا دن چن لے۔ اُمّ القریٰ تقویم کے مطابق یکم رمضان ${start} کو ہے۔`,
    formH: 'رمضان کا ختم بنائیں',
    defaultTitle: `رمضان ${hy} کا ختم`,
    formHint: 'یہاں خاندان یا گروپ کا نام لکھ سکتے ہیں۔ نہ اکاؤنٹ، نہ فون نمبر۔',
    submit: 'رمضان کا ختم بنائیں',
    tableH: `رمضان ${hy} میں ختمِ قرآن کا جدول`,
    tableP: short
      ? 'اُمّ القریٰ تقویم میں اس سال رمضان ۲۹ دن کا ہے، اس لیے آخری دو پارے آخری دن پڑھے جائیں گے۔ اگر آپ کے ہاں مہینہ ۳۰ دن کا ہو تو تیسواں پارہ تیسویں دن کا ہے۔'
      : 'اُمّ القریٰ تقویم میں اس سال رمضان ۳۰ دن کا ہے، اس لیے ہر دن کا ایک پارہ ہے۔ اگر آپ کے ہاں مہینہ ۲۹ دن کا ہو تو آخری دو پارے آخری دن پڑھ لیں۔',
    thDay: 'دن', thJuz: 'پارہ', thRange: 'کہاں سے کہاں تک',
    stepsH: 'یہ کیسے کام کرتا ہے؟',
    steps: [
      { t: 'ختم بنائیں اور لنک بھیجیں', d: 'گھر والوں یا دوستوں کے گروپ کے لیے ایک ہی لنک، فوراً تیار۔' },
      { t: 'ہر فرد اپنا دن چنے', d: 'ایک دن یا کئی دن۔ اگر آپ پانچ ہیں تو ہر ایک کے حصے میں چھ پارے آتے ہیں۔' },
      { t: 'اپنا دن کیلنڈر میں ڈالیں', d: 'ایک بٹن سے آپ کا پارہ فون کے کیلنڈر میں آ جاتا ہے، تاکہ بھول نہ ہو۔' },
      { t: 'پڑھیں اور تصدیق کریں', d: 'پڑھنے کے بعد «پڑھ لیا» دبائیں۔ جس پارے کے دن کے بعد دو دن تک تصدیق نہ ہو وہ گروپ کو واپس مل جاتا ہے۔' },
    ],
    notesH: 'شروع کرنے سے پہلے',
    notes: [
      'پاروں کو دنوں پر بانٹنا صرف پابندی میں مدد کے لیے ہے؛ کسی خاص دن کسی خاص پارے کی کوئی الگ فضیلت نہیں۔',
      'ہر قاری کو اپنے پڑھے ہوئے کا اجر ملتا ہے، اور ایک پارہ پڑھنا پورا قرآن ختم کرنا نہیں۔',
      'اگر آپ کے ملک میں رمضان اُمّ القریٰ سے ایک دن بعد شروع ہو تو اپنے ملک کے حساب سے پڑھیں؛ مہلت میں اس کی گنجائش ہے۔',
    ],
    faqH: 'عام سوالات',
    faq: [
      { q: 'رمضان میں قرآن ختم کرنے کے لیے روزانہ کتنے صفحات پڑھوں؟', a: 'مدینہ کے مصحف میں ایک پارہ تقریباً بیس صفحات کا ہے۔ پانچوں نمازوں کے بعد چار چار صفحات پڑھنے سے روزانہ ایک پارہ مکمل ہو جاتا ہے۔' },
      { q: 'رمضان ۲۹ دن کا اور پارے تیس، پھر کیا کریں؟', a: 'انتیسواں اور تیسواں پارہ آخری دن پڑھ لیں، یا ان میں سے ایک پہلے پڑھ لیں۔' },
      { q: 'کیا میں اپنا پارہ ابھی لے سکتا ہوں؟', a: 'جی ہاں۔ آپ نے جتنا بھی پہلے لیا ہو، پارہ اپنے دن اور اس کے بعد دو دن تک آپ کے نام محفوظ رہتا ہے۔' },
      { q: 'میرا دن گزر گیا، اب کیا کروں؟', a: 'اگلے دو دنوں میں پڑھ کر تصدیق کر دیں۔ ممکن نہ ہو تو «پارہ واپس کریں» دبائیں تاکہ کوئی اور لے لے۔' },
      { q: 'رمضان میں قرآن کا خاص اہتمام کیوں؟', a: 'اللہ تعالیٰ نے فرمایا کہ رمضان وہ مہینہ ہے جس میں قرآن نازل کیا گیا (البقرہ: ۱۸۵)۔ بخاری و مسلم میں ہے کہ جبریل علیہ السلام رمضان کی ہر رات نبی ﷺ سے ملتے اور آپ کے ساتھ قرآن کا دور کرتے تھے۔' },
    ],
    otherH: 'بغیر تاریخوں کا ختم',
    otherP: 'اگر چند دنوں میں مکمل ہونے والا ختم چاہیے، جس میں ہر پارے کا دن مقرر نہ ہو، تو یہ صفحہ ہے:',
    otherCta: 'اجتماعی ختمِ قرآن',
    pageIntro: 'ہر پارے کا رمضان میں اپنا دن ہے۔ اپنا دن چنیں تو وہ آپ کے نام محفوظ ہو جائے گا، پھر اس دن اپنا پارہ زبان سے پڑھیں اور تصدیق کریں۔',
    newNote: 'اس صفحے کا لنک اپنے گروپ کو بھیجیں تاکہ ہر فرد اپنا دن چن لے۔ لنک اپنے پاس بھی رکھیں، یہی اس ختم تک واپسی کا واحد راستہ ہے۔',
    linkShort: 'گھر والوں کے ساتھ رمضان کا ختم',
    linkLong: 'رمضان کا ختم: ہر دن ایک پارہ',
    afterPrayer: 'رمضان قرآن کا مہینہ ہے۔ مل کر پڑھیں، ہر دن ایک پارہ۔',
    afterPrayerCta: 'گھر والوں کے ساتھ رمضان کا ختم شروع کریں',
    grid,
  });
}
