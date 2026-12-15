#!/usr/bin/env bash
# Downloads the open datasets used to build the app's offline map data.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p raw/geocode
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
curl -fsSL -o raw/ne50.geojson "$NE"
curl -fsSL -o raw/countries.json https://raw.githubusercontent.com/mledoze/countries/master/dist/countries.json
for a in ADM1 ADM2 ADM3 ADM4; do
  curl -fsSL -o "raw/$a.geojson" \
    "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/BGD/$a/geoBoundaries-BGD-${a}_simplified.geojson"
done
for f in divisions districts upazilas unions; do
  curl -fsSL -o "raw/geocode/$f.json" "https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master/$f/$f.json"
done
echo done
