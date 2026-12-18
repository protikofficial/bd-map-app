# প্রো ওয়ার্ল্ড ম্যাপ (bd-map-app)

বিশ্ব গ্লোব → দেশ → বিভাগ → জেলা → উপজেলা → ইউনিয়ন পর্যন্ত ট্যাপ করে ঢোকা যায় এমন অ্যান্ড্রয়েড ম্যাপ অ্যাপ।

- UI: `app/src/main/assets/www` (HTML + JS + d3, WebView-এর ভেতরে চলে)
- ডেটা: `tools/build_data.py` (geoBoundaries, Natural Earth, bangladesh-geocode থেকে)
- APK: GitHub Actions বিল্ড করে → **Releases → latest → BDMap.apk**

## ডেটার উৎস
- সীমানা: [geoBoundaries](https://www.geoboundaries.org) (CC BY 4.0), [Natural Earth](https://www.naturalearthdata.com) (Public Domain)
- বাংলা নাম/ওয়েবসাইট: [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode)
- দেশের তথ্য: [mledoze/countries](https://github.com/mledoze/countries)
- বিবরণ: উইকিপিডিয়া (CC BY-SA), অ্যাপ চালু অবস্থায় ইন্টারনেট থেকে

## v2
- ম্যাপ ইঞ্জিন: MapLibre GL (গ্লোব, 3D, টেরেইন), ম্যাপ-ডেটা OpenFreeMap (OpenStreetMap), স্যাটেলাইট Esri
- সার্চ: Photon, ঠিকানা: Nominatim, রুট: routing.openstreetmap.de (OSRM)
- সব দেশের প্রশাসনিক স্তর: geoBoundaries থেকে অন-ডিমান্ড
- স্থির সাইনিং কী (`app/debug.keystore`) ব্যবহার হয়, তাই নতুন ভার্সন পুরোনোটার ওপর আপডেট হয়

## v4
- শুরুতে সৌরজগৎ (three.js): সূর্য, ৮টি গ্রহ, ঘুরন্ত পৃথিবী — পৃথিবীতে ট্যাপ করলে কাছে এসে ম্যাপের নীল গ্লোবে মিশে যায়
- গ্লোব: NASA Blue Marble (Public Domain) + Esri স্যাটেলাইট; ডিফল্ট ভাষা ইংরেজি
- বিল্ডিং: OSM ফুটপ্রিন্ট + জানালা/ফ্লোর-লাইনসহ facade টেক্সচার, ছাদ, আন্দাজি উচ্চতা; বেশি রাস্তা ও নাম
- রুট: "Your location" অপশন, সরলরেখা + রুটের দূরত্ব, দৌড় মোড
- স্থানের বিবরণ: দীর্ঘ উইকিপিডিয়া বর্ণনা, ছবির গ্যালারি (Wikimedia Commons), বিখ্যাত স্থান
- গ্রাফিক্স কোয়ালিটি সেটিং + অটো FPS গভর্নর (ল্যাগ কমাতে)
