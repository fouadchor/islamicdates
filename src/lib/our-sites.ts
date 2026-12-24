// The team's other websites, listed on the about-us page only. Deliberately not in
// the site-wide footer: some of these sites link back here, and thousands of
// identical footer links between sites of one owner look like a link exchange,
// on a domain Google already distrusts.
// Urdu points at the English version, since none of these sites has an Urdu one.
import { type Lang, pick } from './data';

export interface OurSite { name: string; href: string; about: string }

export const ourSitesT = (lang: Lang) => ({
  h: pick(lang, 'مواقعنا الأخرى', 'Our other websites', 'ہماری دیگر ویب سائٹس'),
  intro: pick(lang,
    'إلى جانب التقويم الهجري، لدينا مواقع أخرى قد تفيدك:',
    'Besides the Hijri Calendar, we have other websites you may find useful:',
    'ہجری کیلنڈر کے علاوہ ہماری کچھ اور ویب سائٹس بھی ہیں جو آپ کے کام آ سکتی ہیں:'),
});

export const ourSites = (lang: Lang): OurSite[] => [
  {
    name: pick(lang, 'ثوابك', 'Thawabak', 'Thawabak'),
    href: pick(lang, 'https://thawabak.com/', 'https://thawabak.com/en', 'https://thawabak.com/en'),
    about: pick(lang,
      'ختمات قرآن جماعية وصفحات دعاء ومواقيت الصلاة، مع تطبيق للهاتف.',
      'Group Quran khatmas, dua pages and prayer times, with a mobile app.',
      'اجتماعی ختمِ قرآن، دعا کے صفحات اور مواقیتِ نماز، موبائل ایپ کے ساتھ۔'),
  },
  {
    name: pick(lang, 'عائلات قطر', 'Qatar Families', 'Qatar Families'),
    href: pick(lang, 'https://qatarfamilies.com/', 'https://qatarfamilies.com/en/', 'https://qatarfamilies.com/en/'),
    about: pick(lang,
      'مقارنة مدارس قطر حسب الرسوم والمنهج والمنطقة.',
      'Compare schools in Qatar by fees, curriculum and area.',
      'قطر کے اسکولوں کا فیس، نصاب اور علاقے کے لحاظ سے موازنہ۔'),
  },
  {
    name: pick(lang, 'مدارس تعليم القيادة في قطر', 'Driving School Qatar', 'Driving School Qatar'),
    href: pick(lang, 'https://drivingschoolqatar.com/ar/', 'https://drivingschoolqatar.com/', 'https://drivingschoolqatar.com/'),
    about: pick(lang,
      'مقارنة أسعار مدارس القيادة، وخطوات الحصول على الرخصة، واختبار تجريبي.',
      'Driving school prices, the steps to a licence, and a practice test.',
      'ڈرائیونگ اسکولوں کی فیس، لائسنس کے مراحل اور مشقی ٹیسٹ۔'),
  },
  {
    name: pick(lang, 'كريف ستوديو', 'Crave Studio', 'Crave Studio'),
    href: pick(lang, 'https://cravestudioqa.com/', 'https://cravestudioqa.com/en/', 'https://cravestudioqa.com/en/'),
    about: pick(lang,
      'تصوير فوتوغرافي وفيديو للمطاعم والمقاهي والمتاجر في الدوحة.',
      'Photography and video for restaurants, cafés and shops in Doha.',
      'دوحہ میں ریستورانوں، کیفے اور دکانوں کے لیے فوٹوگرافی اور ویڈیو۔'),
  },
];
