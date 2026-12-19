/* World Map — planet facts + detail panel (English / বাংলা). Exposes window.Planets */
(function () {
'use strict';
const BN = '০১২৩৪৫৬৭৮৯';
let LANG = 'en';
const bn = () => LANG === 'bn';
const dg = (s) => (bn() ? String(s).replace(/[0-9]/g, (d) => BN[d]) : String(s));
const tr = (p) => (Array.isArray(p) ? (bn() ? p[1] : p[0]) : p);
function num(n, maxDec) {
  if (n == null || isNaN(n)) return '—';
  const a = Math.abs(n); let s;
  if (a >= 1000) s = Math.round(n).toLocaleString('en-US');
  else if (a >= 100) s = String(Math.round(n * 10) / 10);
  else if (a >= 10) s = String(Math.round(n * 100) / 100);
  else if (a >= 1) s = String(Math.round(n * 1000) / 1000);
  else if (a === 0) s = '0';
  else s = String(Number(n.toPrecision(3)));
  if (maxDec === 0) s = Math.round(n).toLocaleString('en-US');
  return dg(s);
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* Earth = reference. diam: equatorial km · massE: Earth masses · g: m/s² · esc: km/s · dens: g/cm³ · au · orbit: Earth days
   rot: sidereal rotation hours (negative = retrograde) · day: solar-day text · tilt: degrees */
const E = { diam: 12756, massE: 1, g: 9.807, au: 1, orbit: 365.26, rot: 23.934, dens: 5.51, esc: 11.19 };
const DATA = {
  sun: {
    sym: '☉', col: '#ffb02e', tex: 'sun', order: 0,
    type: ['Star · G2V yellow dwarf', 'নক্ষত্র · G2V হলুদ বামন'],
    diam: 1392700, massE: 333000, kg: '1.989×10³⁰', g: 274, esc: 617.5, dens: 1.41, au: 0, distM: 0, orbit: 0, rot: 609.1, tilt: 7.25,
    temp: ['5,505 °C surface · 15 million °C core', '৫,৫০৫° সে. পৃষ্ঠ · ১.৫ কোটি° সে. কেন্দ্র'], moons: ['8 planets orbit it', '৮টি গ্রহ প্রদক্ষিণ করে'], rings: ['—', '—'], day: ['25 days at the equator, 35 at the poles', 'বিষুবরেখায় ২৫ দিন, মেরুতে ৩৫ দিন'],
    intro: ['The Sun is the star at the centre of our Solar System. Its gravity holds all eight planets together, and its light and heat make life on Earth possible. It is a middle-aged star, about 4.6 billion years old.',
      'সূর্য আমাদের সৌরজগতের কেন্দ্রের নক্ষত্র। এর মহাকর্ষই আটটি গ্রহকে ধরে রেখেছে, আর এর আলো ও তাপেই পৃথিবীতে প্রাণ সম্ভব হয়েছে। এটি প্রায় ৪৬০ কোটি বছর বয়সী একটি মধ্যবয়সী নক্ষত্র।'],
    view: ['You are looking at the photosphere — the visible surface. Dark patches are sunspots, cooler regions driven by magnetic fields.', 'আপনি আলোকমণ্ডল দেখছেন — সূর্যের দৃশ্যমান পৃষ্ঠ। কালো দাগগুলো সৌরকলঙ্ক — চৌম্বক ক্ষেত্রের কারণে সৃষ্ট তুলনামূলক ঠান্ডা এলাকা।'],
    atmo: ['Hot plasma: 73% hydrogen, 25% helium, 2% heavier elements. Above the surface lies the chromosphere and the million-degree corona.', 'উত্তপ্ত প্লাজমা: ৭৩% হাইড্রোজেন, ২৫% হিলিয়াম, ২% ভারী মৌল। পৃষ্ঠের উপরে আছে ক্রোমোস্ফিয়ার আর দশ লক্ষ ডিগ্রি তাপমাত্রার করোনা।'],
    comp: [['Hydrogen', 'হাইড্রোজেন', 73], ['Helium', 'হিলিয়াম', 25], ['Other', 'অন্যান্য', 2]],
    facts: [['About 1.3 million Earths could fit inside the Sun.', 'সূর্যের ভেতরে প্রায় ১৩ লক্ষ পৃথিবী ঢুকে যেতে পারে।'],
      ['Sunlight takes about 8 minutes 20 seconds to reach Earth.', 'সূর্যের আলো পৃথিবীতে পৌঁছাতে প্রায় ৮ মিনিট ২০ সেকেন্ড লাগে।'],
      ['It holds 99.86% of all the mass in the Solar System.', 'সৌরজগতের মোট ভরের ৯৯.৮৬% এই সূর্যেই।'],
      ['Every second it turns about 4 million tonnes of matter into energy by nuclear fusion.', 'নিউক্লিয়ার ফিউশনে প্রতি সেকেন্ডে এটি প্রায় ৪০ লক্ষ টন পদার্থকে শক্তিতে রূপান্তর করে।'],
      ['Its activity follows an ~11-year cycle of sunspots and solar storms.', 'এর সক্রিয়তা প্রায় ১১ বছরের একটি চক্রে (সৌরকলঙ্ক ও সৌরঝড়) ওঠানামা করে।'],
      ['In about 5 billion years it will swell into a red giant.', 'প্রায় ৫০০ কোটি বছর পর এটি ফুলে উঠে লোহিত দানব হবে।']],
    missions: [['Parker Solar Probe (NASA, 2018) — the first spacecraft to fly through the corona', 'পার্কার সোলার প্রোব (নাসা, ২০১৮) — করোনার ভেতর দিয়ে উড়ে যাওয়া প্রথম মহাকাশযান'], ['Solar Orbiter (ESA/NASA, 2020)', 'সোলার অরবিটার (ইএসএ/নাসা, ২০২০)'], ['Aditya-L1 (ISRO, 2023)', 'আদিত্য-এল১ (ইসরো, ২০২৩)'], ['SOHO (1995) and SDO (2010)', 'সোহো (১৯৯৫) ও এসডিও (২০১০)']],
    known: ['Known since prehistory', 'আদিকাল থেকে পরিচিত'],
  },
  mercury: {
    sym: '☿', col: '#b9a894', tex: 'mercurymap.jpg', bump: 'mercurybump.jpg', bumpScale: 1.6, order: 1,
    type: ['Terrestrial planet · 1st from the Sun', 'পার্থিব গ্রহ · সূর্য থেকে ১ম'],
    diam: 4879, massE: 0.0553, kg: '3.30×10²³', g: 3.7, esc: 4.25, dens: 5.43, au: 0.387, distM: 57.9, orbit: 87.97, rot: 1407.6, tilt: 0.034,
    temp: ['−180 °C (night) to 430 °C (day)', '−১৮০° সে. (রাত) থেকে ৪৩০° সে. (দিন)'], moons: ['None', 'নেই'], rings: ['None', 'নেই'], day: ['176 Earth days (sunrise to sunrise)', '১৭৬ পৃথিবী-দিন (সূর্যোদয় থেকে সূর্যোদয়)'],
    intro: ['Mercury is the smallest planet and the closest to the Sun. It has almost no atmosphere to hold heat, so the sunlit side is scorching while the night side is freezing. Its surface is covered in craters, much like the Moon.',
      'বুধ সবচেয়ে ছোট এবং সূর্যের সবচেয়ে কাছের গ্রহ। তাপ ধরে রাখার মতো বায়ুমণ্ডল প্রায় নেই, তাই দিনের দিকটা জ্বলন্ত আর রাতের দিকটা জমাট ঠান্ডা। এর পৃষ্ঠ চাঁদের মতোই গর্তে ভরা।'],
    view: ['Satellite view: a grey, cratered world. The huge Caloris Basin (≈1,550 km wide) is one of the largest impact craters in the Solar System.', 'স্যাটেলাইট ভিউ: ধূসর, গর্তে ভরা এক জগৎ। বিশাল ক্যালোরিস অববাহিকা (প্রায় ১,৫৫০ কিমি চওড়া) সৌরজগতের অন্যতম বৃহৎ উল্কা-আঘাতের গর্ত।'],
    atmo: ['A very thin exosphere of oxygen, sodium, hydrogen and helium — almost a vacuum.', 'অক্সিজেন, সোডিয়াম, হাইড্রোজেন ও হিলিয়ামের অত্যন্ত পাতলা এক্সোস্ফিয়ার — প্রায় শূন্যস্থান।'],
    comp: [['Oxygen', 'অক্সিজেন', 42], ['Sodium', 'সোডিয়াম', 29], ['Hydrogen', 'হাইড্রোজেন', 22], ['Helium', 'হিলিয়াম', 6], ['Other', 'অন্যান্য', 1]],
    facts: [['A year (88 days) is shorter than one Mercury day (176 days).', 'এখানে এক বছর (৮৮ দিন) এক সৌর-দিনের (১৭৬ দিন) চেয়ে ছোট।'],
      ['Despite being closest to the Sun, it is not the hottest planet — Venus is.', 'সূর্যের সবচেয়ে কাছে হলেও এটি সবচেয়ে উষ্ণ গ্রহ নয় — শুক্র।'],
      ['Ice exists in permanently shadowed craters near its poles.', 'মেরুর কাছের চিরছায়াময় গর্তগুলোতে বরফ আছে।'],
      ['Its iron core makes up about 85% of the planet’s radius.', 'এর লোহার কেন্দ্রমণ্ডল গ্রহের ব্যাসার্ধের প্রায় ৮৫%।']],
    missions: [['Mariner 10 (NASA, 1974–75)', 'ম্যারিনার ১০ (নাসা, ১৯৭৪–৭৫)'], ['MESSENGER (NASA) — orbited 2011–2015', 'মেসেঞ্জার (নাসা) — ২০১১–২০১৫ কক্ষপথে ছিল'], ['BepiColombo (ESA/JAXA, launched 2018)', 'বেপিকলম্বো (ইএসএ/জাক্সা, উৎক্ষেপণ ২০১৮)']],
    known: ['Known since prehistory', 'আদিকাল থেকে পরিচিত'],
  },
  venus: {
    sym: '♀', col: '#e8b86a', tex: 'venusmap.jpg', bump: 'venusbump.jpg', bumpScale: 1.2, order: 2, atmoGlow: 0xffd9a0,
    type: ['Terrestrial planet · 2nd from the Sun', 'পার্থিব গ্রহ · সূর্য থেকে ২য়'],
    diam: 12104, massE: 0.815, kg: '4.87×10²⁴', g: 8.87, esc: 10.36, dens: 5.24, au: 0.723, distM: 108.2, orbit: 224.7, rot: -5832.5, tilt: 177.4,
    temp: ['About 464 °C everywhere', 'সর্বত্র প্রায় ৪৬৪° সে.'], moons: ['None', 'নেই'], rings: ['None', 'নেই'], day: ['117 Earth days (sunrise to sunrise)', '১১৭ পৃথিবী-দিন (সূর্যোদয় থেকে সূর্যোদয়)'],
    intro: ['Venus is almost Earth’s twin in size, but a runaway greenhouse effect makes it the hottest planet. A dense carbon-dioxide atmosphere crushes the surface with 92 times Earth’s pressure, and thick sulphuric-acid clouds hide the ground.',
      'আকারে শুক্র প্রায় পৃথিবীর জমজ, কিন্তু অনিয়ন্ত্রিত গ্রিনহাউস প্রভাবে এটি সবচেয়ে উষ্ণ গ্রহ। ঘন কার্বন-ডাই-অক্সাইড বায়ুমণ্ডল পৃষ্ঠকে পৃথিবীর ৯২ গুণ চাপে পিষে রাখে, আর সালফিউরিক অ্যাসিডের ঘন মেঘ ভূমিকে ঢেকে রাখে।'],
    view: ['Satellite view: the surface seen here is a radar map from NASA’s Magellan probe — visible light cannot pass the clouds. Bright areas are rough highlands, dark areas smooth plains.', 'স্যাটেলাইট ভিউ: এখানে নাসার ম্যাগেলান মহাকাশযানের রাডার-মানচিত্র দেখা যাচ্ছে — মেঘ ভেদ করে সাধারণ আলো যায় না। উজ্জ্বল অংশ রুক্ষ উচ্চভূমি, কালো অংশ মসৃণ সমভূমি।'],
    atmo: ['Extremely dense: about 96.5% carbon dioxide and 3.5% nitrogen, with clouds of sulphuric acid.', 'অত্যন্ত ঘন: প্রায় ৯৬.৫% কার্বন-ডাই-অক্সাইড ও ৩.৫% নাইট্রোজেন, সঙ্গে সালফিউরিক অ্যাসিডের মেঘ।'],
    comp: [['Carbon dioxide', 'কার্বন-ডাই-অক্সাইড', 96.5], ['Nitrogen', 'নাইট্রোজেন', 3.5]],
    facts: [['It spins backwards (retrograde) — the Sun rises in the west.', 'এটি উল্টো দিকে ঘোরে — সূর্য ওঠে পশ্চিমে।'],
      ['A Venus day (243 Earth days) is longer than its year (225 days).', 'শুক্রের এক ঘূর্ণন (২৪৩ পৃথিবী-দিন) তার বছরের (২২৫ দিন) চেয়ে লম্বা।'],
      ['Soviet Venera landers survived on the surface for only minutes to about two hours.', 'সোভিয়েত ভেনেরা ল্যান্ডারগুলো পৃষ্ঠে মাত্র কয়েক মিনিট থেকে প্রায় দুই ঘণ্টা টিকেছিল।'],
      ['It is the brightest “star” in our evening and morning sky.', 'আমাদের সন্ধ্যা ও ভোরের আকাশের সবচেয়ে উজ্জ্বল “তারা” এটিই।']],
    missions: [['Venera 7 (USSR, 1970) — first soft landing on another planet', 'ভেনেরা ৭ (সোভিয়েত, ১৯৭০) — অন্য গ্রহে প্রথম নরম অবতরণ'], ['Magellan (NASA, 1990–94) — radar map of the surface', 'ম্যাগেলান (নাসা, ১৯৯০–৯৪) — পৃষ্ঠের রাডার-মানচিত্র'], ['Akatsuki (JAXA, 2010)', 'আকাৎসুকি (জাক্সা, ২০১০)'], ['Planned: DAVINCI, VERITAS, EnVision', 'পরিকল্পিত: ডা ভিঞ্চি, ভেরিটাস, এনভিশন']],
    known: ['Known since prehistory', 'আদিকাল থেকে পরিচিত'],
  },
  earth: {
    sym: '🜨', col: '#4aa3ff', tex: 'earth', order: 3,
    type: ['Terrestrial planet · 3rd from the Sun', 'পার্থিব গ্রহ · সূর্য থেকে ৩য়'],
    diam: 12756, massE: 1, kg: '5.97×10²⁴', g: 9.807, esc: 11.19, dens: 5.51, au: 1, distM: 149.6, orbit: 365.26, rot: 23.934, tilt: 23.44,
    temp: ['Average 15 °C (record −89 to 57 °C)', 'গড় ১৫° সে. (রেকর্ড −৮৯ থেকে ৫৭° সে.)'], moons: ['1 (the Moon)', '১টি (চাঁদ)'], rings: ['None', 'নেই'], day: ['24 hours', '২৪ ঘণ্টা'],
    intro: ['Earth is our home and the only world known to host life. About 71% of its surface is covered by liquid water, and a protective atmosphere and magnetic field shield living things from harmful radiation.',
      'পৃথিবী আমাদের বাড়ি এবং প্রাণের অস্তিত্ব জানা একমাত্র গ্রহ। এর পৃষ্ঠের প্রায় ৭১% তরল পানিতে ঢাকা, আর বায়ুমণ্ডল ও চৌম্বক ক্ষেত্র প্রাণীদের ক্ষতিকর বিকিরণ থেকে রক্ষা করে।'],
    view: ['Tap the Earth in the Solar System to open the full satellite map with countries, cities and buildings.', 'দেশ, শহর ও বিল্ডিংসহ পূর্ণ স্যাটেলাইট ম্যাপ খুলতে সৌরজগতে পৃথিবীতে ট্যাপ করুন।'],
    atmo: ['78% nitrogen, 21% oxygen, about 1% argon, plus water vapour and carbon dioxide.', '৭৮% নাইট্রোজেন, ২১% অক্সিজেন, প্রায় ১% আর্গন এবং জলীয় বাষ্প ও কার্বন-ডাই-অক্সাইড।'],
    comp: [['Nitrogen', 'নাইট্রোজেন', 78], ['Oxygen', 'অক্সিজেন', 21], ['Argon & others', 'আর্গন ও অন্যান্য', 1]],
    facts: [['The only planet not named after a god; its name just means “ground”.', 'দেবতার নামে নাম নয় এমন একমাত্র গ্রহ; নামের অর্থই “মাটি”।'],
      ['Earth is about 4.54 billion years old.', 'পৃথিবীর বয়স প্রায় ৪৫৪ কোটি বছর।'],
      ['The Moon stabilises its axial tilt, giving steady seasons.', 'চাঁদ অক্ষের হেলান স্থির রাখে, তাই ঋতু নিয়মিত থাকে।'],
      ['The highest point is Mount Everest (8,849 m); the deepest is the Mariana Trench (≈10,935 m).', 'সর্বোচ্চ বিন্দু মাউন্ট এভারেস্ট (৮,৮৪৯ মিটার); গভীরতম স্থান মারিয়ানা ট্রেঞ্চ (প্রায় ১০,৯৩৫ মিটার)।']],
    missions: [['Over 11,000 satellites orbit Earth', 'এগারো হাজারেরও বেশি কৃত্রিম উপগ্রহ পৃথিবী প্রদক্ষিণ করছে'], ['International Space Station (since 1998)', 'আন্তর্জাতিক মহাকাশ কেন্দ্র (১৯৯৮ থেকে)']],
    known: ['Home planet', 'আমাদের গ্রহ'],
  },
  mars: {
    sym: '♂', col: '#d9693a', tex: 'marsmap1k.jpg', bump: 'marsbump1k.jpg', bumpScale: 2.2, order: 4,
    type: ['Terrestrial planet · 4th from the Sun', 'পার্থিব গ্রহ · সূর্য থেকে ৪র্থ'],
    diam: 6779, massE: 0.107, kg: '6.42×10²³', g: 3.71, esc: 5.03, dens: 3.93, au: 1.524, distM: 227.9, orbit: 686.98, rot: 24.623, tilt: 25.19,
    temp: ['Average −65 °C (−140 to 20 °C)', 'গড় −৬৫° সে. (−১৪০ থেকে ২০° সে.)'], moons: ['2 (Phobos, Deimos)', '২টি (ফোবোস, ডিমোস)'], rings: ['None', 'নেই'], day: ['24 h 39 min (a “sol”)', '২৪ ঘণ্টা ৩৯ মিনিট (এক “সল”)'],
    intro: ['Mars is a cold, dusty desert world with the tallest volcano and the deepest canyon in the Solar System. Dry river valleys and minerals formed in water show that it was once warmer and wetter — a prime target in the search for past life.',
      'মঙ্গল এক শীতল, ধুলোময় মরুভূমির গ্রহ, যেখানে সৌরজগতের সবচেয়ে উঁচু আগ্নেয়গিরি ও সবচেয়ে গভীর গিরিখাত আছে। শুকনো নদী-উপত্যকা ও পানিতে তৈরি খনিজ দেখায় একসময় এটি উষ্ণ ও আর্দ্র ছিল — অতীতের প্রাণের খোঁজে প্রধান লক্ষ্য।'],
    view: ['Satellite view: orange-red plains with dark volcanic regions and white polar ice caps. Olympus Mons (21.9 km high) and the 4,000 km Valles Marineris canyon are the giants here.', 'স্যাটেলাইট ভিউ: কমলা-লাল সমভূমি, গাঢ় আগ্নেয় অঞ্চল ও সাদা মেরু-বরফ। অলিম্পাস মনস (২১.৯ কিমি উঁচু) আর ৪,০০০ কিমি লম্বা ভ্যালেস মেরিনারিস গিরিখাত এখানকার দানব।'],
    atmo: ['Thin: about 95% carbon dioxide, 2.8% nitrogen, 2% argon. Surface pressure is under 1% of Earth’s.', 'পাতলা: প্রায় ৯৫% কার্বন-ডাই-অক্সাইড, ২.৮% নাইট্রোজেন, ২% আর্গন। পৃষ্ঠের চাপ পৃথিবীর ১%-এরও কম।'],
    comp: [['Carbon dioxide', 'কার্বন-ডাই-অক্সাইড', 95], ['Nitrogen', 'নাইট্রোজেন', 2.8], ['Argon', 'আর্গন', 2], ['Other', 'অন্যান্য', 0.2]],
    facts: [['The red colour comes from iron oxide (rust) in the dust.', 'ধুলোর আয়রন অক্সাইড (মরচে) থেকেই লাল রং।'],
      ['Dust storms can cover the whole planet for weeks.', 'ধুলোঝড় কয়েক সপ্তাহ ধরে পুরো গ্রহ ঢেকে দিতে পারে।'],
      ['Gravity is only 38% of Earth’s — you could jump nearly three times higher.', 'অভিকর্ষ পৃথিবীর মাত্র ৩৮% — আপনি প্রায় তিনগুণ উঁচুতে লাফ দিতে পারবেন।'],
      ['Sunsets on Mars look blue.', 'মঙ্গলের সূর্যাস্ত নীল দেখায়।']],
    missions: [['Viking 1 & 2 (NASA, 1976) — first successful landers', 'ভাইকিং ১ ও ২ (নাসা, ১৯৭৬) — প্রথম সফল ল্যান্ডার'], ['Curiosity (2012) and Perseverance (2021) rovers, with the Ingenuity helicopter', 'কিউরিওসিটি (২০১২) ও পারসিভারেন্স (২০২১) রোভার, সঙ্গে ইনজেনুইটি হেলিকপ্টার'], ['Mangalyaan (ISRO, 2014), Hope (UAE, 2021), Tianwen-1 / Zhurong (China, 2021)', 'মঙ্গলযান (ইসরো, ২০১৪), হোপ (আমিরাত, ২০২১), তিয়ানওয়েন-১ / ঝুরং (চীন, ২০২১)']],
    known: ['Known since prehistory', 'আদিকাল থেকে পরিচিত'],
  },
  jupiter: {
    sym: '♃', col: '#d8a878', tex: 'jupitermap.jpg', order: 5,
    type: ['Gas giant · 5th from the Sun', 'গ্যাস দানব · সূর্য থেকে ৫ম'],
    diam: 142984, massE: 317.8, kg: '1.898×10²⁷', g: 24.79, esc: 59.5, dens: 1.33, au: 5.204, distM: 778.5, orbit: 4332.6, rot: 9.925, tilt: 3.13,
    temp: ['About −110 °C at the cloud tops', 'মেঘের চূড়ায় প্রায় −১১০° সে.'], moons: ['95+ confirmed (Io, Europa, Ganymede, Callisto are the giants)', '৯৫+ নিশ্চিত (আইও, ইউরোপা, গ্যানিমিড, ক্যালিস্টো প্রধান)'], rings: ['Faint, thin rings', 'ক্ষীণ, পাতলা বলয়'], day: ['9 h 56 min — the shortest day of any planet', '৯ ঘণ্টা ৫৬ মিনিট — সব গ্রহের মধ্যে ছোটতম দিন'],
    intro: ['Jupiter is the largest planet — more than twice as massive as all the other planets combined. It has no solid surface: what you see are bands of storm clouds, including the Great Red Spot, a giant storm that has raged for centuries.',
      'বৃহস্পতি সবচেয়ে বড় গ্রহ — অন্য সব গ্রহের মিলিত ভরের দ্বিগুণেরও বেশি। এর কোনো কঠিন পৃষ্ঠ নেই: যা দেখছেন তা ঝড়ো মেঘের পটি, যার মধ্যে আছে গ্রেট রেড স্পট — কয়েকশো বছর ধরে চলা এক বিশাল ঝড়।'],
    view: ['Satellite view: cloud tops arranged in light zones and dark belts, with the Great Red Spot. There is no ground to see — only deep atmosphere.', 'স্যাটেলাইট ভিউ: হালকা অঞ্চল আর গাঢ় পটিতে সাজানো মেঘের চূড়া, সঙ্গে গ্রেট রেড স্পট। দেখার মতো ভূমি নেই — শুধু গভীর বায়ুমণ্ডল।'],
    atmo: ['About 90% hydrogen and 10% helium, with traces of methane, ammonia and water vapour.', 'প্রায় ৯০% হাইড্রোজেন ও ১০% হিলিয়াম, সঙ্গে সামান্য মিথেন, অ্যামোনিয়া ও জলীয় বাষ্প।'],
    comp: [['Hydrogen', 'হাইড্রোজেন', 90], ['Helium', 'হিলিয়াম', 10]],
    facts: [['Over 1,300 Earths could fit inside Jupiter.', 'বৃহস্পতির ভেতরে ১,৩০০-এরও বেশি পৃথিবী ঢুকতে পারে।'],
      ['The Great Red Spot is wider than Earth.', 'গ্রেট রেড স্পট পৃথিবীর চেয়েও চওড়া।'],
      ['Ganymede, its moon, is bigger than Mercury.', 'এর চাঁদ গ্যানিমিড বুধের চেয়েও বড়।'],
      ['Europa hides a salty ocean under its ice — a target for life searches.', 'ইউরোপার বরফের নিচে লবণাক্ত সাগর লুকিয়ে আছে — প্রাণ খোঁজার লক্ষ্য।']],
    missions: [['Pioneer 10 & 11 (1973–74), Voyager 1 & 2 (1979)', 'পাইওনিয়ার ১০ ও ১১ (১৯৭৩–৭৪), ভয়েজার ১ ও ২ (১৯৭৯)'], ['Galileo (1995–2003)', 'গ্যালিলিও (১৯৯৫–২০০৩)'], ['Juno (NASA, orbiting since 2016)', 'জুনো (নাসা, ২০১৬ থেকে কক্ষপথে)'], ['JUICE (ESA, 2023) and Europa Clipper (NASA, 2024)', 'জুস (ইএসএ, ২০২৩) ও ইউরোপা ক্লিপার (নাসা, ২০২৪)']],
    known: ['Known since prehistory (moons found by Galileo, 1610)', 'আদিকাল থেকে পরিচিত (গ্যালিলিও ১৬১০ সালে চাঁদ আবিষ্কার করেন)'],
  },
  saturn: {
    sym: '♄', col: '#e3c791', tex: 'saturnmap.jpg', order: 6, rings: true,
    type: ['Gas giant · 6th from the Sun', 'গ্যাস দানব · সূর্য থেকে ৬ষ্ঠ'],
    diam: 120536, massE: 95.16, kg: '5.683×10²⁶', g: 10.44, esc: 35.5, dens: 0.69, au: 9.583, distM: 1433.5, orbit: 10759, rot: 10.56, tilt: 26.73,
    temp: ['About −140 °C at the cloud tops', 'মেঘের চূড়ায় প্রায় −১৪০° সে.'], moons: ['274 confirmed (2025 count), including Titan', '২৭৪টি নিশ্চিত (২০২৫-এর হিসাব), টাইটান সহ'], rings: ['Seven main rings of ice, 282,000 km wide', 'বরফের সাতটি প্রধান বলয়, ২,৮২,০০০ কিমি চওড়া'], day: ['10 h 34 min', '১০ ঘণ্টা ৩৪ মিনিট'],
    intro: ['Saturn is famous for its spectacular rings made of billions of chunks of ice and rock. It is the least dense planet — less dense than water — and the second largest in the Solar System.',
      'শনি বিখ্যাত তার চমৎকার বলয়ের জন্য, যা কোটি কোটি বরফ ও পাথরের টুকরায় তৈরি। এটি সবচেয়ে কম ঘনত্বের গ্রহ — পানির চেয়েও হালকা — এবং সৌরজগতের দ্বিতীয় বৃহত্তম।'],
    view: ['Satellite view: pale gold cloud bands and the bright ring system. The rings are only about 10 metres thick in places.', 'স্যাটেলাইট ভিউ: ফ্যাকাশে সোনালি মেঘের পটি আর উজ্জ্বল বলয়-ব্যবস্থা। কোথাও কোথাও বলয় মাত্র প্রায় ১০ মিটার পুরু।'],
    atmo: ['About 96% hydrogen and 3% helium, with traces of methane and ammonia.', 'প্রায় ৯৬% হাইড্রোজেন ও ৩% হিলিয়াম, সঙ্গে সামান্য মিথেন ও অ্যামোনিয়া।'],
    comp: [['Hydrogen', 'হাইড্রোজেন', 96], ['Helium', 'হিলিয়াম', 3], ['Other', 'অন্যান্য', 1]],
    facts: [['It would float in a bathtub big enough to hold it.', 'যথেষ্ট বড় পানির টবে রাখলে এটি ভেসে থাকত।'],
      ['Titan, its largest moon, has thick air and lakes of liquid methane.', 'এর বৃহত্তম চাঁদ টাইটানে ঘন বায়ু ও তরল মিথেনের হ্রদ আছে।'],
      ['A hexagon-shaped jet stream circles its north pole.', 'উত্তর মেরুকে ঘিরে ষড়ভুজ আকারের এক জেট স্রোত আছে।'],
      ['Enceladus shoots water geysers into space from an ocean beneath its ice.', 'এনসেলাডাস বরফের নিচের সাগর থেকে মহাকাশে পানির ফোয়ারা ছোঁড়ে।']],
    missions: [['Pioneer 11 (1979), Voyager 1 & 2 (1980–81)', 'পাইওনিয়ার ১১ (১৯৭৯), ভয়েজার ১ ও ২ (১৯৮০–৮১)'], ['Cassini–Huygens (2004–2017); Huygens landed on Titan in 2005', 'ক্যাসিনি–হাইজেন্স (২০০৪–২০১৭); ২০০৫-এ হাইজেন্স টাইটানে নামে'], ['Dragonfly rotorcraft to Titan (planned)', 'টাইটানে ড্রাগনফ্লাই রোটরক্রাফট (পরিকল্পিত)']],
    known: ['Known since prehistory (rings seen by Galileo, 1610)', 'আদিকাল থেকে পরিচিত (গ্যালিলিও ১৬১০-এ বলয় দেখেন)'],
  },
  uranus: {
    sym: '⛢', col: '#9fe0e6', tex: 'uranusmap.jpg', order: 7,
    type: ['Ice giant · 7th from the Sun', 'বরফ দানব · সূর্য থেকে ৭ম'],
    diam: 51118, massE: 14.54, kg: '8.68×10²⁵', g: 8.69, esc: 21.3, dens: 1.27, au: 19.19, distM: 2872.5, orbit: 30688, rot: -17.24, tilt: 97.77,
    temp: ['About −195 °C (record low −224 °C)', 'প্রায় −১৯৫° সে. (সর্বনিম্ন −২২৪° সে.)'], moons: ['29 known (2025)', '২৯টি পরিচিত (২০২৫)'], rings: ['13 faint rings', '১৩টি ক্ষীণ বলয়'], day: ['17 h 14 min (retrograde)', '১৭ ঘণ্টা ১৪ মিনিট (বিপরীতমুখী)'],
    intro: ['Uranus is an ice giant that rolls around the Sun on its side, tilted almost 98°. Methane in its atmosphere absorbs red light and gives the planet its pale blue-green colour.',
      'ইউরেনাস এক বরফ দানব যা প্রায় ৯৮° কাত হয়ে সূর্যকে প্রদক্ষিণ করে। বায়ুমণ্ডলের মিথেন লাল আলো শুষে নেয়, তাই গ্রহটি ফ্যাকাশে নীলচে-সবুজ দেখায়।'],
    view: ['Satellite view: a calm, featureless blue-green globe of methane haze. Its faint rings are nearly vertical.', 'স্যাটেলাইট ভিউ: মিথেন কুয়াশায় ঢাকা শান্ত, বৈশিষ্ট্যহীন নীলচে-সবুজ গোলক। এর ক্ষীণ বলয়গুলো প্রায় খাড়া।'],
    atmo: ['About 83% hydrogen, 15% helium and 2.3% methane.', 'প্রায় ৮৩% হাইড্রোজেন, ১৫% হিলিয়াম ও ২.৩% মিথেন।'],
    comp: [['Hydrogen', 'হাইড্রোজেন', 83], ['Helium', 'হিলিয়াম', 15], ['Methane', 'মিথেন', 2.3]],
    facts: [['Its poles get 42 years of sunlight followed by 42 years of darkness.', 'এর মেরুতে ৪২ বছর সূর্যালোক, তারপর ৪২ বছর অন্ধকার থাকে।'],
      ['It was the first planet found with a telescope (William Herschel, 1781).', 'টেলিস্কোপে আবিষ্কৃত প্রথম গ্রহ (উইলিয়াম হার্শেল, ১৭৮১)।'],
      ['Its moons are named after characters from Shakespeare and Pope.', 'এর চাঁদগুলোর নাম শেক্সপিয়র ও পোপের চরিত্র থেকে।']],
    missions: [['Voyager 2 (NASA, flyby 1986) — the only spacecraft to visit', 'ভয়েজার ২ (নাসা, ফ্লাইবাই ১৯৮৬) — এখন পর্যন্ত একমাত্র মহাকাশযান'], ['Uranus orbiter and probe proposed as a future priority', 'ভবিষ্যতের অগ্রাধিকার হিসেবে ইউরেনাস অরবিটার ও প্রোব প্রস্তাবিত']],
    known: ['Discovered 1781 by William Herschel', '১৭৮১ সালে উইলিয়াম হার্শেল আবিষ্কার করেন'],
  },
  neptune: {
    sym: '♆', col: '#5b7fff', tex: 'neptunemap.jpg', order: 8,
    type: ['Ice giant · 8th from the Sun', 'বরফ দানব · সূর্য থেকে ৮ম'],
    diam: 49528, massE: 17.15, kg: '1.024×10²⁶', g: 11.15, esc: 23.5, dens: 1.64, au: 30.07, distM: 4495.1, orbit: 60182, rot: 16.11, tilt: 28.32,
    temp: ['About −200 °C', 'প্রায় −২০০° সে.'], moons: ['16 known (2024)', '১৬টি পরিচিত (২০২৪)'], rings: ['5 main faint rings', '৫টি প্রধান ক্ষীণ বলয়'], day: ['16 h 6 min', '১৬ ঘণ্টা ৬ মিনিট'],
    intro: ['Neptune is the farthest planet from the Sun — a dark, cold, windy world. Its deep-blue colour hides the fastest winds in the Solar System, reaching about 2,100 km/h.',
      'নেপচুন সূর্য থেকে সবচেয়ে দূরের গ্রহ — অন্ধকার, ঠান্ডা ও ঝোড়ো এক জগৎ। এর গাঢ় নীল রঙের আড়ালে আছে সৌরজগতের দ্রুততম বাতাস, যার গতি প্রায় ২,১০০ কিমি/ঘণ্টা।'],
    view: ['Satellite view: deep blue with bright streaks of methane cloud and the dark storm spots seen by Voyager 2.', 'স্যাটেলাইট ভিউ: গাঢ় নীল, মিথেন মেঘের উজ্জ্বল রেখা এবং ভয়েজার ২-এর দেখা কালো ঝড়ের দাগ।'],
    atmo: ['About 80% hydrogen, 19% helium and 1.5% methane.', 'প্রায় ৮০% হাইড্রোজেন, ১৯% হিলিয়াম ও ১.৫% মিথেন।'],
    comp: [['Hydrogen', 'হাইড্রোজেন', 80], ['Helium', 'হিলিয়াম', 19], ['Methane', 'মিথেন', 1.5]],
    facts: [['Found in 1846 by mathematics: its position was predicted before anyone saw it.', '১৮৪৬ সালে গণিতের হিসাবে পাওয়া গেছে: কেউ দেখার আগেই এর অবস্থান ভবিষ্যদ্বাণী করা হয়েছিল।'],
      ['One Neptune year lasts about 165 Earth years.', 'নেপচুনের এক বছর প্রায় ১৬৫ পৃথিবী-বছরের সমান।'],
      ['Its largest moon Triton orbits backwards and is slowly spiralling inward.', 'এর বৃহত্তম চাঁদ ট্রাইটন উল্টো দিকে ঘোরে এবং ধীরে ধীরে ভেতরে সরছে।']],
    missions: [['Voyager 2 (NASA, flyby 1989) — the only spacecraft to visit', 'ভয়েজার ২ (নাসা, ফ্লাইবাই ১৯৮৯) — এখন পর্যন্ত একমাত্র মহাকাশযান']],
    known: ['Discovered 1846 (Le Verrier, Adams; observed by Galle)', '১৮৪৬ সালে আবিষ্কৃত (ল্য ভেরিয়ে, অ্যাডামস; গ্যালে পর্যবেক্ষণ করেন)'],
  },
  pluto: {
    sym: '♇', col: '#c9b8a6', tex: 'plutomap1k.jpg', bump: 'plutobump1k.jpg', bumpScale: 1.5, order: 9,
    type: ['Dwarf planet · Kuiper Belt', 'বামন গ্রহ · কুইপার বেল্ট'],
    diam: 2377, massE: 0.0022, kg: '1.30×10²²', g: 0.62, esc: 1.21, dens: 1.85, au: 39.48, distM: 5906.4, orbit: 90560, rot: -153.3, tilt: 122.5,
    temp: ['About −230 °C', 'প্রায় −২৩০° সে.'], moons: ['5 (Charon, Nix, Hydra, Kerberos, Styx)', '৫টি (শ্যারন, নিক্স, হাইড্রা, কার্বেরোস, স্টিক্স)'], rings: ['None', 'নেই'], day: ['6.4 Earth days (retrograde)', '৬.৪ পৃথিবী-দিন (বিপরীতমুখী)'],
    intro: ['Pluto is a small, icy dwarf planet in the Kuiper Belt beyond Neptune. It was called the ninth planet from 1930 until it was reclassified as a dwarf planet in 2006. NASA’s New Horizons revealed mountains of water ice and a heart-shaped plain of nitrogen ice.',
      'প্লুটো নেপচুনের ওপারে কুইপার বেল্টের ছোট, বরফে ঢাকা এক বামন গ্রহ। ১৯৩০ থেকে এটিকে নবম গ্রহ বলা হতো; ২০০৬ সালে এটি বামন গ্রহ হিসেবে পুনর্শ্রেণিভুক্ত হয়। নাসার নিউ হরাইজনস দেখিয়েছে পানির বরফের পাহাড় আর নাইট্রোজেন বরফের হৃদয়-আকৃতির সমভূমি।'],
    view: ['Satellite view: the bright heart-shaped Tombaugh Regio (Sputnik Planitia) beside dark, reddish regions stained by organic molecules.', 'স্যাটেলাইট ভিউ: উজ্জ্বল হৃদয়-আকৃতির টম্বো অঞ্চল (স্পুটনিক সমভূমি), পাশে জৈব অণুতে লালচে গাঢ় এলাকা।'],
    atmo: ['A very thin, temporary atmosphere of nitrogen, methane and carbon monoxide.', 'নাইট্রোজেন, মিথেন ও কার্বন মনোক্সাইডের অত্যন্ত পাতলা, অস্থায়ী বায়ুমণ্ডল।'],
    comp: [['Nitrogen', 'নাইট্রোজেন', 99], ['Methane & CO', 'মিথেন ও CO', 1]],
    facts: [['Pluto is smaller than Earth’s Moon.', 'প্লুটো আমাদের চাঁদের চেয়েও ছোট।'],
      ['Its moon Charon is so large that the two orbit a point in space between them.', 'এর চাঁদ শ্যারন এত বড় যে দুটিই তাদের মাঝের একটি বিন্দুকে ঘিরে ঘোরে।'],
      ['It has not completed one orbit since its discovery in 1930.', '১৯৩০ সালে আবিষ্কারের পর থেকে এটি এখনও একটি পূর্ণ কক্ষপথ শেষ করেনি।']],
    missions: [['New Horizons (NASA) — flyby on 14 July 2015', 'নিউ হরাইজনস (নাসা) — ১৪ জুলাই ২০১৫-তে ফ্লাইবাই']],
    known: ['Discovered 1930 by Clyde Tombaugh', '১৯৩০ সালে ক্লাইড টম্বো আবিষ্কার করেন'],
  },
  moon: {
    sym: '☾', col: '#cfcfcf', tex: 'moonmap1k.jpg', bump: 'moonbump1k.jpg', bumpScale: 2.0, order: 3.5,
    type: ['Natural satellite of Earth', 'পৃথিবীর প্রাকৃতিক উপগ্রহ'],
    diam: 3475, massE: 0.0123, kg: '7.35×10²²', g: 1.62, esc: 2.38, dens: 3.34, au: 1, distM: 0.3844, orbit: 27.32, rot: 655.7, tilt: 6.68,
    temp: ['−173 °C (night) to 127 °C (day)', '−১৭৩° সে. (রাত) থেকে ১২৭° সে. (দিন)'], moons: ['None', 'নেই'], rings: ['None', 'নেই'], day: ['29.5 Earth days (full cycle of phases)', '২৯.৫ পৃথিবী-দিন (সব কলা সম্পূর্ণ)'],
    intro: ['The Moon is Earth’s only natural satellite and the only other world humans have walked on. It always shows us the same face because its rotation matches its orbit, and its pull creates our ocean tides.',
      'চাঁদ পৃথিবীর একমাত্র প্রাকৃতিক উপগ্রহ এবং মানুষ যে একমাত্র অন্য জগতে হেঁটেছে। ঘূর্ণন ও প্রদক্ষিণের সময় সমান বলে এটি সবসময় আমাদের দিকে একই পিঠ দেখায়, আর এর টানেই সমুদ্রে জোয়ার-ভাটা হয়।'],
    view: ['Satellite view: bright, cratered highlands and dark basaltic plains (“maria”) formed by ancient lava flows.', 'স্যাটেলাইট ভিউ: উজ্জ্বল, গর্তে ভরা উচ্চভূমি আর প্রাচীন লাভা-প্রবাহে তৈরি গাঢ় ব্যাসল্ট সমভূমি (“মারিয়া”)।'],
    atmo: ['Essentially none — only a trace exosphere.', 'প্রায় নেই — শুধু অতি সামান্য এক্সোস্ফিয়ার।'],
    comp: [['Exosphere (trace)', 'এক্সোস্ফিয়ার (সামান্য)', 1]],
    facts: [['The Moon is about 384,400 km away and drifts 3.8 cm farther every year.', 'চাঁদ প্রায় ৩,৮৪,৪০০ কিমি দূরে এবং প্রতি বছর ৩.৮ সেমি করে সরে যাচ্ছে।'],
      ['Twelve astronauts walked on it between 1969 and 1972 (Apollo).', '১৯৬৯ থেকে ১৯৭২-এর মধ্যে বারো জন নভোচারী এতে হেঁটেছেন (অ্যাপোলো)।'],
      ['Chandrayaan-3 (India, 2023) landed near the lunar south pole.', 'চন্দ্রযান-৩ (ভারত, ২০২৩) চাঁদের দক্ষিণ মেরুর কাছে অবতরণ করে।']],
    missions: [['Apollo 11 (1969) — first crewed landing', 'অ্যাপোলো ১১ (১৯৬৯) — প্রথম মানব অবতরণ'], ['Chandrayaan-3 (ISRO, 2023), Chang’e missions (China)', 'চন্দ্রযান-৩ (ইসরো, ২০২৩), চাং’ই অভিযান (চীন)'], ['Artemis programme (NASA) — planned crewed return', 'আর্টেমিস কর্মসূচি (নাসা) — পরিকল্পিত মানব প্রত্যাবর্তন']],
    known: ['Known since prehistory', 'আদিকাল থেকে পরিচিত'],
  },
};
const ORDER = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const NAME = {
  sun: ['Sun', 'সূর্য'], mercury: ['Mercury', 'বুধ'], venus: ['Venus', 'শুক্র'], earth: ['Earth', 'পৃথিবী'], moon: ['Moon', 'চাঁদ'], mars: ['Mars', 'মঙ্গল'],
  jupiter: ['Jupiter', 'বৃহস্পতি'], saturn: ['Saturn', 'শনি'], uranus: ['Uranus', 'ইউরেনাস'], neptune: ['Neptune', 'নেপচুন'], pluto: ['Pluto', 'প্লুটো'],
};
const SIZE_ROW = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const L = (en, bnS) => (bn() ? bnS : en);
const nm = (id) => tr(NAME[id]);

/* ---------- panel html ---------- */
function bars(id, cmpId) {
  const d = DATA[id], c = DATA[cmpId];
  const rows = [
    [L('Diameter', 'ব্যাস'), d.diam, c.diam, (v) => num(v) + ' ' + L('km', 'কিমি')],
    [L('Mass (Earths)', 'ভর (পৃথিবী = ১)'), d.massE, c.massE, (v) => num(v)],
    [L('Surface gravity', 'পৃষ্ঠের অভিকর্ষ'), d.g, c.g, (v) => num(v) + ' ' + L('m/s²', 'মি/সে²')],
    [L('Density', 'ঘনত্ব'), d.dens, c.dens, (v) => num(v) + ' ' + L('g/cm³', 'গ্রা/সেমি³')],
    [L('Distance from Sun', 'সূর্য থেকে দূরত্ব'), d.au, c.au, (v) => num(v) + ' AU'],
    [L('Year (orbit)', 'বছর (প্রদক্ষিণ)'), d.orbit, c.orbit, (v) => num(v) + ' ' + L('days', 'দিন')],
    [L('Rotation', 'ঘূর্ণন'), Math.abs(d.rot), Math.abs(c.rot), (v) => num(v) + ' ' + L('hours', 'ঘণ্টা')],
    [L('Escape speed', 'মুক্তিবেগ'), d.esc, c.esc, (v) => num(v) + ' ' + L('km/s', 'কিমি/সে')],
  ].filter((r) => r[1] > 0 && r[2] > 0);
  const html = rows.map(([k, a, b, f]) => {
    const mx = Math.max(a, b), wa = Math.max(2, a / mx * 100), wb = Math.max(2, b / mx * 100); const ratio = a / b;
    const rt = ratio >= 1 ? num(ratio) + '×' : '1/' + num(1 / ratio) + '×';
    return `<div class="cmp"><div class="ck">${k}<span>${rt}</span></div>
      <div class="bar"><i style="width:${wa}%;background:${d.col}"></i><em>${nm(id)} · ${f(a)}</em></div>
      <div class="bar"><i style="width:${wb}%;background:${c.col}"></i><em>${nm(cmpId)} · ${f(b)}</em></div></div>`;
  }).join('');
  return html;
}
function sizeChart(id) {
  const max = 142984, W = 330, H = 140, ids = SIZE_ROW; const mxPx = 84; let x = 6; const parts = [];
  const dia = ids.map((k) => Math.max(3, DATA[k].diam / max * mxPx));
  const tot = dia.reduce((a, b) => a + b, 0) + (ids.length - 1) * 9; x = Math.max(4, (W - tot) / 2);
  ids.forEach((k, i) => {
    const d = dia[i], cx = x + d / 2, cy = 48; x += d + 9;
    const sel = k === id;
    parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy}" r="${(d / 2).toFixed(1)}" fill="${DATA[k].col}" ${sel ? 'stroke="#fff" stroke-width="2"' : ''} opacity="${sel || id === 'sun' || id === 'moon' ? 1 : 0.55}"/>`);
    parts.push(`<text x="${cx.toFixed(1)}" y="${i % 2 ? 114 : 100}" text-anchor="middle" font-size="9.5" fill="${sel ? '#fff' : '#9db0c8'}" font-weight="${sel ? 700 : 400}">${esc(nm(k))}</text>`);
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="size chart">${parts.join('')}</svg>`;
}
function stat(k, v) { return `<div class="st"><span>${k}</span><b>${v}</b></div>`; }
function panel(id, cmpId, w) {
  const d = DATA[id]; const isSun = id === 'sun';
  const fmtDist = isSun ? L('149.6 million km from Earth', 'পৃথিবী থেকে ১৪.৯৬ কোটি কিমি') : id === 'moon' ? L('384,400 km from Earth', 'পৃথিবী থেকে ৩,৮৪,৪০০ কিমি') : `${num(d.distM)} ${L('million km', 'মিলিয়ন কিমি')} (${num(d.au)} AU)`;
  const year = isSun ? L('~230 million years around the galaxy', 'গ্যালাক্সি প্রদক্ষিণে ~২৩ কোটি বছর') : d.orbit >= 700 ? `${num(d.orbit / 365.26)} ${L('Earth years', 'পৃথিবী-বছর')}` : `${num(d.orbit)} ${L('Earth days', 'পৃথিবী-দিন')}`;
  const rot = (d.rot < 0 ? L('Retrograde · ', 'বিপরীতমুখী · ') : '') + (Math.abs(d.rot) >= 48 ? `${num(Math.abs(d.rot) / 24)} ${L('days', 'দিন')}` : `${num(Math.abs(d.rot))} ${L('hours', 'ঘণ্টা')}`);
  const cmpOpts = ORDER.filter((k) => k !== id && k !== 'moon' && k !== 'sun').map((k) => `<option value="${k}" ${k === cmpId ? 'selected' : ''}>${nm(k)}</option>`).join('');
  const kidsOf = (arr) => arr.map((x) => `<li>${esc(tr(x))}</li>`).join('');
  const comp = d.comp.map(([a, b, p]) => `<div class="bar thin"><i style="width:${Math.max(2, p)}%;background:${d.col}"></i><em>${esc(L(a, b))} · ${dg(p)}%</em></div>`).join('');
  const sensible = id !== 'sun' && id !== 'earth' && id !== 'moon';
  return `
  <p class="pv-intro">${esc(tr(d.intro))}</p>
  <div class="pv-view">🛰 ${esc(tr(d.view))}</div>
  <div class="pv-grid">
    ${stat(L('Diameter', 'ব্যাস'), `${num(d.diam)} ${L('km', 'কিমি')}`)}
    ${stat(L('Day', 'দিন'), esc(tr(d.day)))}
    ${stat(L('Year', 'বছর'), year)}
    ${stat(L('Gravity', 'অভিকর্ষ'), `${num(d.g)} ${L('m/s²', 'মি/সে²')} (${num(d.g / E.g)}× ${L('Earth', 'পৃথিবী')})`)}
    ${stat(L('Temperature', 'তাপমাত্রা'), esc(tr(d.temp)))}
    ${stat(L('Moons', 'চাঁদ'), esc(tr(d.moons)))}
  </div>
  <h3>${L('Compare', 'তুলনা করুন')} <select class="pv-cmp">${cmpOpts}</select></h3>
  ${bars(id, cmpId)}
  <h3>${L('Size among the planets', 'গ্রহদের মধ্যে আকার')}</h3>${sizeChart(id)}
  <div class="pv-calc"><h3>${L(`You on ${nm(id)}`, `${nm(id)}-এ আপনি`)}</h3>
    <div class="calc"><label>${L('Your weight (kg)', 'আপনার ওজন (কেজি)')}<input id="pvW" type="number" inputmode="decimal" value="60" min="1" max="400"></label>
    <label>${L('Your age (years)', 'আপনার বয়স (বছর)')}<input id="pvA" type="number" inputmode="decimal" value="25" min="1" max="120"></label></div>
    <div class="calc-out" id="pvOut"></div></div>
  <h3>${L('Atmosphere', 'বায়ুমণ্ডল')}</h3><p>${esc(tr(d.atmo))}</p>${comp}
  <h3>${L('Full data', 'সম্পূর্ণ তথ্য')}</h3>
  <div class="pv-table">
    ${row(L('Type', 'ধরন'), esc(tr(d.type)))}
    ${row(L('Mass', 'ভর'), `${d.kg} kg (${num(d.massE)} ${L('Earths', 'পৃথিবী')})`)}
    ${row(L('Density', 'ঘনত্ব'), `${num(d.dens)} ${L('g/cm³', 'গ্রা/সেমি³')}`)}
    ${row(L('Escape speed', 'মুক্তিবেগ'), `${num(d.esc)} ${L('km/s', 'কিমি/সে')}`)}
    ${row(L('Distance from Sun', 'সূর্য থেকে দূরত্ব'), fmtDist)}
    ${row(L('One orbit', 'এক প্রদক্ষিণ'), year)}
    ${row(L('One rotation', 'এক ঘূর্ণন'), rot)}
    ${row(L('Axial tilt', 'অক্ষের হেলান'), `${num(d.tilt)}°`)}
    ${row(L('Rings', 'বলয়'), esc(tr(d.rings)))}
    ${row(L('Discovery', 'আবিষ্কার'), esc(tr(d.known)))}
  </div>
  <h3>${L('Did you know?', 'জানেন কি?')}</h3><ul>${kidsOf(d.facts)}</ul>
  <h3>${L('Missions', 'মহাকাশ অভিযান')}</h3><ul>${kidsOf(d.missions)}</ul>
  <p class="pv-credit">${L('Planet maps: NASA data, textures © planetpixelemporium.com (non-commercial)', 'গ্রহের মানচিত্র: নাসার তথ্য, টেক্সচার © planetpixelemporium.com (অবাণিজ্যিক)')}</p>`;
}
function row(k, v) { return `<div class="row"><div class="k">${k}</div><div class="v">${v}</div></div>`; }
function calc(id) {
  const out = document.getElementById('pvOut'); if (!out) return; const d = DATA[id];
  const w = parseFloat(document.getElementById('pvW').value) || 0, a = parseFloat(document.getElementById('pvA').value) || 0;
  if (id === 'sun') { out.innerHTML = esc(L('The Sun has no surface to stand on — but you would weigh about ' + num(w * d.g / E.g, 0) + ' kg in its gravity at the photosphere.', 'সূর্যে দাঁড়ানোর মতো পৃষ্ঠ নেই — তবু আলোকমণ্ডলের অভিকর্ষে আপনার ওজন হতো প্রায় ' + num(w * d.g / E.g, 0) + ' কেজি।')); return; }
  const wt = w * d.g / E.g; const yrs = d.orbit ? a * 365.26 / d.orbit : 0;
  const age = d.orbit >= 27 && id !== 'moon' ? num(yrs) : id === 'moon' ? num(a * 365.26 / 27.32) : num(yrs);
  out.innerHTML = `⚖ ${L('Your weight', 'আপনার ওজন')}: <b>${num(wt)} ${L('kg', 'কেজি')}</b><br>🎂 ${L('Your age in ' + nm(id) + ' years', nm(id) + '-এর বছরে আপনার বয়স')}: <b>${age}</b>`;
}

/* ---------- mounting ---------- */
let M = null, cur = null, cmp = 'earth';
function mount(o) {
  M = o; // {root, chips, onOpen(id), onClose(), onEarth(), lang}
  LANG = o.lang || 'en';
  const r = o.root;
  r.innerHTML = `<div class="pv-top"><button class="pv-back" aria-label="back">‹</button><div class="pv-title"><b id="pvName"></b><small id="pvType"></small></div><button class="pv-mapbtn" id="pvMapBtn">🗺 <span></span></button></div>
    <div class="pv-sheet" id="pvSheet"><div class="pv-grab" id="pvGrab"></div><div class="pv-body" id="pvBody"></div></div>
    <div id="pvFlat"><img class="fl-img" alt=""><div class="fl-pin"></div><div class="fl-t"></div><button class="pv-back fl-x" aria-label="close">✕</button><div class="fl-info"></div></div>`;
  r.querySelector('#pvMapBtn').onclick = () => flatOpen();
  r.querySelector('#pvFlat .fl-x').onclick = () => flatClose(); flatBind(r.querySelector('#pvFlat'));
  r.querySelector('.pv-back').onclick = () => close();
  const sh = r.querySelector('#pvSheet');
  r.querySelector('#pvGrab').onclick = () => sh.classList.toggle('full');
  if (o.chips) renderChips();
}
function renderChips() {
  const c = M && M.chips; if (!c) return;
  c.innerHTML = ORDER.map((id) => `<button data-id="${id}" style="--c:${DATA[id].col}"><i></i>${esc(nm(id))}</button>`).join('');
  c.querySelectorAll('button').forEach((b) => { b.onclick = () => { if (b.dataset.id === 'earth' && M.onEarth) M.onEarth(); else open(b.dataset.id); }; });
}
function open(id) {
  if (!DATA[id] || !M) return; cur = id; if (cmp === id) cmp = id === 'earth' ? 'mars' : 'earth';
  const r = M.root; r.classList.add('on'); M.chips && M.chips.classList.add('hide');
  render(); const sh = r.querySelector('#pvSheet'); sh.classList.remove('full'); r.querySelector('#pvBody').scrollTop = 0;
  if (M.onOpen) M.onOpen(id);
}
function render() {
  if (!cur || !M) return; const r = M.root, d = DATA[cur];
  const mb = r.querySelector('#pvMapBtn'); mb.style.display = d.tex === 'earth' ? 'none' : ''; mb.querySelector('span').textContent = L('Surface map', 'পৃষ্ঠের মানচিত্র');
  r.querySelector('#pvName').textContent = nm(cur); r.querySelector('#pvType').textContent = tr(d.type);
  const body = r.querySelector('#pvBody'); const st = body.scrollTop;
  body.innerHTML = panel(cur, cmp === cur ? 'earth' : cmp);
  const sel = body.querySelector('.pv-cmp'); if (sel) sel.onchange = () => { cmp = sel.value; render(); };
  const ws = body.querySelector('#pvW'), as = body.querySelector('#pvA'); if (ws) { ws.oninput = () => calc(cur); as.oninput = () => calc(cur); calc(cur); }
  body.scrollTop = st;
}
/* ---------- flat surface map (satellite-style, pan + pinch zoom, tap for latitude / longitude) ---------- */
let FL = null;
function flatEl() { return M && M.root.querySelector('#pvFlat'); }
function flatClamp() {
  const el = flatEl(), img = el.querySelector('.fl-img'); const W = el.clientWidth, H = el.clientHeight, iw = FL.iw * FL.k, ih = FL.ih * FL.k;
  FL.x = iw <= W ? (W - iw) / 2 : Math.max(W - iw, Math.min(0, FL.x)); FL.y = ih <= H ? (H - ih) / 2 : Math.max(H - ih, Math.min(0, FL.y));
  img.style.transform = `translate(${FL.x}px,${FL.y}px) scale(${FL.k})`;
  const pin = el.querySelector('.fl-pin'); if (FL.pin) { pin.style.display = 'block'; pin.style.left = (FL.x + FL.pin[0] * iw) + 'px'; pin.style.top = (FL.y + FL.pin[1] * ih) + 'px'; } else pin.style.display = 'none';
}
function flatOpen() {
  const d = cur && DATA[cur]; if (!d || d.tex === 'earth' || !M) return; const el = flatEl(), img = el.querySelector('.fl-img');
  el.classList.add('on'); el.querySelector('.fl-t').textContent = nm(cur) + ' · ' + L('Surface map', 'পৃষ্ঠের মানচিত্র'); el.querySelector('.fl-info').innerHTML = esc(tr(d.view)) + '<br><small>' + esc(L('Drag to pan · pinch to zoom · tap for coordinates', 'টেনে সরান · পিঞ্চ করে জুম · স্থানাঙ্ক দেখতে ট্যাপ করুন')) + '</small>';
  const go = () => { const W = el.clientWidth, H = el.clientHeight; FL = { iw: img.naturalWidth, ih: img.naturalHeight, k: 1, x: 0, y: 0, pin: null, pt: new Map(), d0: 0 }; img.style.width = FL.iw + 'px'; img.style.height = FL.ih + 'px'; FL.kmin = Math.min(W / FL.iw, H / FL.ih); FL.k = Math.max(W / FL.iw, H / FL.ih); FL.kmax = FL.k * 7; FL.x = (W - FL.iw * FL.k) / 2; FL.y = (H - FL.ih * FL.k) / 2; flatClamp(); };
  img.onload = go; img.src = 'img/planets/' + (d.tex === 'sun' ? 'sunmap.jpg' : d.tex); if (img.complete && img.naturalWidth) go();
}
function flatClose() { const el = flatEl(); if (!el || !el.classList.contains('on')) return false; el.classList.remove('on'); FL = null; return true; }
function flatBind(el) {
  const zoomAt = (f, cx, cy) => { if (!FL) return; const nk = Math.max(FL.kmin, Math.min(FL.kmax, FL.k * f)); const r = nk / FL.k; FL.x = cx - (cx - FL.x) * r; FL.y = cy - (cy - FL.y) * r; FL.k = nk; flatClamp(); };
  let tap = null;
  el.addEventListener('pointerdown', (e) => { if (!FL || e.target.closest('button')) return; try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } FL.pt.set(e.pointerId, [e.clientX, e.clientY]); tap = FL.pt.size === 1 ? [e.clientX, e.clientY, Date.now()] : null; if (FL.pt.size === 2) { const [a, b] = [...FL.pt.values()]; FL.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; } });
  el.addEventListener('pointermove', (e) => {
    if (!FL || !FL.pt.has(e.pointerId)) return; const o = FL.pt.get(e.pointerId); const dx = e.clientX - o[0], dy = e.clientY - o[1]; FL.pt.set(e.pointerId, [e.clientX, e.clientY]);
    if (FL.pt.size === 1) { if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 8) tap = null; FL.x += dx; FL.y += dy; flatClamp(); }
    else if (FL.pt.size === 2) { const [a, b] = [...FL.pt.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; zoomAt(d / FL.d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); FL.d0 = d; }
  });
  const up = (e) => {
    if (!FL) return; const had = FL.pt.delete(e.pointerId);
    if (had && tap && FL.pt.size === 0 && Date.now() - tap[2] < 600) {
      const iw = FL.iw * FL.k, ih = FL.ih * FL.k, u = (tap[0] - FL.x) / iw, v = (tap[1] - FL.y) / ih;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) { FL.pin = [u, v]; const lon = u * 360 - 180, lat = 90 - v * 180; el.querySelector('.fl-info').innerHTML = `📍 ${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? L('N', 'উ') : L('S', 'দ')} · ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? L('E', 'পূ') : L('W', 'প')}<br><small>${esc(nm(cur))} — ${esc(L('map resolution ≈ ', 'মানচিত্রের রেজোলিউশন ≈ ') + num(Math.round(DATA[cur].diam * Math.PI / FL.iw)) + L(' km per pixel', ' কিমি/পিক্সেল'))}</small>`; flatClamp(); }
    }
    tap = null;
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY); }, { passive: false });
}
window.pvFlatClose = () => flatClose();
function close() {
  if (!M) return; flatClose(); const r = M.root; if (!r.classList.contains('on')) return; r.classList.remove('on'); cur = null; M.chips && M.chips.classList.remove('hide');
  if (M.onClose) M.onClose();
}
function setLang(l) { LANG = l; if (M && M.chips) renderChips(); if (cur) render(); }
window.Planets = { DATA, ORDER, NAME, mount, open, close, setLang, isOpen: () => !!(M && M.root.classList.contains('on')), current: () => cur, name: nm };
})();
