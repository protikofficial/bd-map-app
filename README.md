# বাংলাদেশ ম্যাপ (bd-map-app)

বিশ্ব গ্লোব → দেশ → বিভাগ → জেলা → উপজেলা → ইউনিয়ন পর্যন্ত ট্যাপ করে ঢোকা যায় এমন অ্যান্ড্রয়েড ম্যাপ অ্যাপ।

- UI: `app/src/main/assets/www` (HTML + JS + d3, WebView-এর ভেতরে চলে)
- ডেটা: `tools/build_data.py` (geoBoundaries, Natural Earth, bangladesh-geocode থেকে)
- APK: GitHub Actions বিল্ড করে → **Releases → latest → BDMap.apk**

## ডেটার উৎস
- সীমানা: [geoBoundaries](https://www.geoboundaries.org) (CC BY 4.0), [Natural Earth](https://www.naturalearthdata.com) (Public Domain)
- বাংলা নাম/ওয়েবসাইট: [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode)
- দেশের তথ্য: [mledoze/countries](https://github.com/mledoze/countries)
- বিবরণ: উইকিপিডিয়া (CC BY-SA), অ্যাপ চালু অবস্থায় ইন্টারনেট থেকে
