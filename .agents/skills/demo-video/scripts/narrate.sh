#!/usr/bin/env bash
set -euo pipefail
D="$1"; VOICE="${VOICE:?set VOICE}"; MODEL="${MODEL:-eleven_v4}"
mkdir -p "$D/audio"
python3 - "$D" <<'PY' > "$D/audio/lines.tsv"
import json,sys,os
for n in json.load(open(sys.argv[1]+'/narration.json')):
    print(n['id']+'\t'+json.dumps({"text":n['text'],"model_id":os.environ["MODEL"],"voice_settings":{"stability":1.0}}))
PY
while IFS=$'\t' read -r id body; do
  [ -s "$D/audio/$id.mp3" ] && [ -s "$D/audio/$id.align.json" ] && continue
  code=$(curl -s -o "$D/audio/$id.raw.json" -w "%{http_code}" -X POST "https://api.elevenlabs.io/v1/text-to-speech/$VOICE/with-timestamps?output_format=mp3_44100_128" -H "xi-api-key: $ELEVENLABS_API_KEY" -H "Content-Type: application/json" -d "$body")
  [ "$code" = "200" ] || { echo "$id $code"; head -c 300 "$D/audio/$id.raw.json"; echo; rm -f "$D/audio/$id.raw.json"; exit 1; }
  python3 - "$D/audio/$id" <<'PY'
import json,sys,base64
base=sys.argv[1]
d=json.load(open(base+'.raw.json'))
open(base+'.mp3','wb').write(base64.b64decode(d['audio_base64']))
json.dump(d.get('alignment') or d.get('normalized_alignment'),open(base+'.align.json','w'))
PY
  rm -f "$D/audio/$id.raw.json"
  echo "$id ok $(stat -c %s "$D/audio/$id.mp3")"
done < "$D/audio/lines.tsv"
