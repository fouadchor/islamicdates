// Country-specific notes for the prayer-times country pages: who publishes the
// official timetable there, and anything a reader in that country needs to know
// before trusting a calculated time. Sentences are [ar, en, ur].
//
// Only countries where the publishing authority is well established are listed;
// a country without an entry simply gets the generic "may differ by a few
// minutes" line. Nothing here states an official angle — the page describes the
// method the site itself uses (read from METHODS), and names the authority to
// check against.

type Tri = [string, string, string];

/** Countries where most mosques follow the Hanafi Asr (later than the default shown). */
export const HANAFI_ASR = new Set(['pk', 'in', 'bd', 'af']);

/** Countries with no single national authority — mosques publish their own timetables. */
const NO_SINGLE_AUTHORITY = new Set(['gb', 'fr', 'de', 'nl', 'be', 'es', 'it', 'se', 'no', 'dk', 'at', 'ch', 'us', 'ca', 'au']);

const AUTHORITY: Record<string, Tri> = {
  sa: [
    'المرجع الرسمي في السعودية هو تقويم أم القرى، وفي شهر رمضان يُؤخَّر أذان العشاء إلى ساعتين بعد المغرب.',
    'The official reference in Saudi Arabia is the Umm al-Qura calendar; during Ramadan the Isha call is moved to two hours after Maghrib.',
    'سعودی عرب میں سرکاری حوالہ اُمّ القریٰ تقویم ہے؛ رمضان میں عشاء کی اذان مغرب کے دو گھنٹے بعد دی جاتی ہے۔',
  ],
  eg: [
    'المواقيت الرسمية في مصر تصدرها الهيئة المصرية العامة للمساحة وتنشرها دار الإفتاء المصرية.',
    'Official times in Egypt are issued by the Egyptian General Survey Authority and published by Dar al-Ifta.',
    'مصر میں سرکاری اوقات مصری جنرل سروے اتھارٹی جاری کرتی ہے اور دار الافتاء انہیں شائع کرتا ہے۔',
  ],
  ma: [
    'المواقيت الرسمية في المغرب تصدرها وزارة الأوقاف والشؤون الإسلامية لكل مدينة على حدة.',
    'Official times in Morocco are issued city by city by the Ministry of Habous and Islamic Affairs.',
    'مراکش میں سرکاری اوقات وزارتِ اوقاف و اسلامی امور ہر شہر کے لیے الگ جاری کرتی ہے۔',
  ],
  dz: [
    'المواقيت الرسمية في الجزائر تصدرها وزارة الشؤون الدينية والأوقاف.',
    'Official times in Algeria are issued by the Ministry of Religious Affairs and Endowments.',
    'الجزائر میں سرکاری اوقات وزارتِ مذہبی امور و اوقاف جاری کرتی ہے۔',
  ],
  tn: [
    'المواقيت الرسمية في تونس تصدرها وزارة الشؤون الدينية.',
    'Official times in Tunisia are issued by the Ministry of Religious Affairs.',
    'تیونس میں سرکاری اوقات وزارتِ مذہبی امور جاری کرتی ہے۔',
  ],
  jo: [
    'المواقيت الرسمية في الأردن تصدرها وزارة الأوقاف والشؤون والمقدسات الإسلامية.',
    'Official times in Jordan are issued by the Ministry of Awqaf, Islamic Affairs and Holy Places.',
    'اردن میں سرکاری اوقات وزارتِ اوقاف و اسلامی امور و مقدسات جاری کرتی ہے۔',
  ],
  ps: [
    'المواقيت الرسمية في فلسطين تصدرها وزارة الأوقاف والشؤون الدينية.',
    'Official times in Palestine are issued by the Ministry of Awqaf and Religious Affairs.',
    'فلسطین میں سرکاری اوقات وزارتِ اوقاف و مذہبی امور جاری کرتی ہے۔',
  ],
  iq: [
    'في العراق يصدر كلٌّ من ديوان الوقف السني وديوان الوقف الشيعي تقويمه، وقد يختلفان في وقتي المغرب والعشاء.',
    'In Iraq the Sunni Endowment and the Shia Endowment each publish their own timetable, and the two can differ at Maghrib and Isha.',
    'عراق میں سنی وقف اور شیعہ وقف دونوں اپنا اپنا نظام الاوقات جاری کرتے ہیں، اور مغرب و عشاء کے اوقات میں فرق ہو سکتا ہے۔',
  ],
  sy: [
    'المواقيت الرسمية في سوريا تصدرها وزارة الأوقاف.',
    'Official times in Syria are issued by the Ministry of Awqaf.',
    'شام میں سرکاری اوقات وزارتِ اوقاف جاری کرتی ہے۔',
  ],
  lb: [
    'المواقيت المعتمدة في لبنان تصدرها دار الفتوى في الجمهورية اللبنانية.',
    'The times followed in Lebanon are issued by Dar al-Fatwa of the Lebanese Republic.',
    'لبنان میں رائج اوقات دار الفتویٰ جاری کرتا ہے۔',
  ],
  ae: [
    'المواقيت الرسمية في الإمارات تصدرها الهيئة العامة للشؤون الإسلامية والأوقاف والزكاة.',
    'Official times in the UAE are issued by the General Authority of Islamic Affairs, Endowments and Zakat.',
    'متحدہ عرب امارات میں سرکاری اوقات جنرل اتھارٹی برائے اسلامی امور، اوقاف و زکوٰۃ جاری کرتی ہے۔',
  ],
  qa: [
    'المواقيت الرسمية في قطر تصدرها وزارة الأوقاف والشؤون الإسلامية وفق التقويم القطري.',
    'Official times in Qatar are issued by the Ministry of Awqaf and Islamic Affairs, following the Qatar Calendar.',
    'قطر میں سرکاری اوقات وزارتِ اوقاف و اسلامی امور قطری تقویم کے مطابق جاری کرتی ہے۔',
  ],
  kw: [
    'المواقيت الرسمية في الكويت تصدرها وزارة الأوقاف والشؤون الإسلامية.',
    'Official times in Kuwait are issued by the Ministry of Awqaf and Islamic Affairs.',
    'کویت میں سرکاری اوقات وزارتِ اوقاف و اسلامی امور جاری کرتی ہے۔',
  ],
  bh: [
    'المواقيت الرسمية في البحرين تصدرها وزارة العدل والشؤون الإسلامية والأوقاف.',
    'Official times in Bahrain are issued by the Ministry of Justice, Islamic Affairs and Endowments.',
    'بحرین میں سرکاری اوقات وزارتِ انصاف، اسلامی امور و اوقاف جاری کرتی ہے۔',
  ],
  om: [
    'المواقيت الرسمية في سلطنة عُمان تصدرها وزارة الأوقاف والشؤون الدينية.',
    'Official times in Oman are issued by the Ministry of Endowments and Religious Affairs.',
    'عمان میں سرکاری اوقات وزارتِ اوقاف و مذہبی امور جاری کرتی ہے۔',
  ],
  tr: [
    'المواقيت الرسمية في تركيا تصدرها رئاسة الشؤون الدينية (ديانت).',
    'Official times in Turkey are issued by the Presidency of Religious Affairs (Diyanet).',
    'ترکی میں سرکاری اوقات ریاستِ امورِ دینیہ (دیانت) جاری کرتی ہے۔',
  ],
  id: [
    'المواقيت الرسمية في إندونيسيا تصدرها وزارة الشؤون الدينية (Kemenag).',
    'Official times in Indonesia are issued by the Ministry of Religious Affairs (Kemenag).',
    'انڈونیشیا میں سرکاری اوقات وزارتِ مذہبی امور (Kemenag) جاری کرتی ہے۔',
  ],
  my: [
    'المواقيت الرسمية في ماليزيا تصدرها إدارة التنمية الإسلامية الماليزية (JAKIM).',
    'Official times in Malaysia are issued by the Department of Islamic Development (JAKIM).',
    'ملائیشیا میں سرکاری اوقات محکمۂ اسلامی ترقی (JAKIM) جاری کرتا ہے۔',
  ],
  sg: [
    'المواقيت الرسمية في سنغافورة يصدرها المجلس الديني الإسلامي (MUIS).',
    'Official times in Singapore are issued by the Islamic Religious Council (MUIS).',
    'سنگاپور میں سرکاری اوقات اسلامی مذہبی کونسل (MUIS) جاری کرتی ہے۔',
  ],
};

const HANAFI_NOTE: Tri = [
  'أغلب المساجد هنا تتّبع المذهب الحنفي في العصر، فيتأخر أذان العصر عن الوقت المعروض؛ اختر «حنفي» من إعدادات صفحة المدينة لترى وقته.',
  'Most mosques here follow the Hanafi school for Asr, which falls later than the time shown; choose "Hanafi" in the settings on a city page to see it.',
  'یہاں اکثر مساجد عصر میں حنفی مذہب پر عمل کرتی ہیں، جس کا وقت یہاں دکھائے گئے وقت سے بعد میں ہوتا ہے؛ شہر کے صفحے کی ترتیبات میں «حنفی» منتخب کریں۔',
];

const NO_AUTHORITY_NOTE: Tri = [
  'لا توجد هنا جهة رسمية واحدة لمواقيت الصلاة؛ تصدر المساجد والمراكز الإسلامية تقاويمها، فيُستحسن الرجوع إلى تقويم مسجدك.',
  'There is no single national authority for prayer times here; mosques and Islamic centres publish their own timetables, so check the one your mosque follows.',
  'یہاں اوقاتِ نماز کا کوئی ایک سرکاری ادارہ نہیں؛ مساجد اور اسلامی مراکز اپنے نظام الاوقات جاری کرتے ہیں، اس لیے اپنی مسجد کا نظام الاوقات دیکھیں۔',
];

/** The notes that apply to a country, in display order. */
export function countryNotes(code: string): Tri[] {
  const out: Tri[] = [];
  if (AUTHORITY[code]) out.push(AUTHORITY[code]);
  if (NO_SINGLE_AUTHORITY.has(code)) out.push(NO_AUTHORITY_NOTE);
  if (HANAFI_ASR.has(code)) out.push(HANAFI_NOTE);
  return out;
}

// French, for the three Maghreb countries. Arabic-speaking readers there very
// often search in Latin script — "awkat salat", "time tunis salat", "salat
// time" and "horaires de prière" together had ~1,150 Bing impressions in a
// month with no clicks at all, because nothing on the Arabic page was written
// in the letters they typed. One sentence, in French, with today's times.
export const MAGHREB_FR: Record<string, { country: string; city: string }> = {
  ma: { country: 'au Maroc', city: 'Casablanca' },
  dz: { country: 'en Algérie', city: 'Alger' },
  tn: { country: 'en Tunisie', city: 'Tunis' },
};
