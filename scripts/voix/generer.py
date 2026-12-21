"""Génère les voix enregistrées de l'appli (sounds/voix/<voix>/<clé>.mp3) avec Piper.

Voix (modèles libres, https://huggingface.co/rhasspy/piper-voices) :
  lea    : fr_FR-siwis-medium (SIWIS, CC BY 4.0) ; mots anglais : en_US-kristin-medium (LibriVox, domaine public)
  pierre : fr_FR-upmc-medium, locuteur « pierre » (UPMC, CC BY-SA 4.0) ; mots anglais : en_US-joe-medium (CC0)
Par défaut (choix de Thomas, 17/12) tout est dit par la voix française ; les mots anglais sont écrits
« à la française » (PRONONCE) pour être bien compris. Option : MODE_ANGLAIS = True fait dire les mots
anglais (liste ANGLAIS) par la voix anglaise du même genre (essai publié en 1.8.1, puis abandonné).

Usage :
  pip install piper-tts
  python3 -m piper.download_voices --data-dir /tmp/voix fr_FR-siwis-medium fr_FR-upmc-medium en_US-kristin-medium en_US-joe-medium
  node scripts/voix/phrases.js          # met à jour phrases.json (serveur local sur le port 8123)
  python3 scripts/voix/generer.py /tmp/voix
Seuls les fichiers manquants sont créés (ajouter --tout pour tout refaire).
"""
import json, re, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np
from piper import PiperVoice, SynthesisConfig

RACINE = Path(__file__).resolve().parents[2]
VOIX = {
    "lea": (("fr_FR-siwis-medium", None), ("en_US-kristin-medium", None)),
    "pierre": (("fr_FR-upmc-medium", 1), ("en_US-joe-medium", None)),
}
# Mots et expressions anglais, dits par la voix anglaise (les plus longs d'abord)
ANGLAIS = ["Jumping jacks", "Mountain climbers", "Russian twist", "Goblet squat", "Hip thrust", "Hollow hold",
           "Dead bug", "Bird dog", "Toe taps", "Criss-cross", "Inchworm", "Thrusters", "Superman", "Burpees",
           "Swing", "kettlebell", "Rowing", "Curl", "Teaser", "Dips"]
TAUX = 24000

# Interrupteur : False = tout en voix française ; True = mots anglais dits par une voix anglaise
MODE_ANGLAIS = False

# Mode français : orthographe « à la française » des mots anglais, comme on les dit en salle de sport
PRONONCE = {
    "Jumping jacks": "Djompingue djacks", "Mountain climbers": "Mountaine claïmeurs", "Russian twist": "Rocheune touiste",
    "Goblet squat": "Goblète squatte", "Hip thrust": "Hipe treuste", "Hollow hold": "Hollo holde", "Dead bug": "Dède beug",
    "Bird dog": "Beurde dogue", "Toe taps": "Tô tapse", "Criss-cross": "Crisse crosse", "Inchworm": "Inche oueurme",
    "Thrusters": "Trusteurs", "Superman": "Supermane", "Burpees": "Beurpize", "Swing": "Souingue",
    "kettlebell": "kettleubel", "Rowing": "Rôwingue", "Curl": "Keurle", "Teaser": "Tizeur", "Dips": "Dipse",
}

# 21/12 : prononciation par PHONÈMES (alphabet phonétique), plus fiable que l'orthographe à la française :
# le lecteur français (espeak) lisait mal les respellings (« Djompingue » → « jon-pin-gue », « Squats » → « squa »,
# « Souingue » → « souin-gue »). On part de la prononciation anglaise (IPA, dictionnaires Cambridge/Merriam-Webster)
# et on la rend avec les sons du français, sans h ni th que les voix françaises ne savent pas dire :
# ʌ → œ, ɪ → i, ɜː/ɚ → œʁ, æ → a, aɪ → aj, aʊ → aw, oʊ → o, ŋ gardé (« parking »), θ → t.
# ˈ marque la syllabe accentuée en anglais. Un mot anglais d'un nouvel exercice = une ligne ici.
# Variantes départagées le 21/12 avec une reconnaissance vocale anglaise (Whisper) : « skwat » compris « squat »
# (« skwɔt » donnait « Scott »), « djompingue » mieux que « djeumpingue ».
PHONEMES = {
    "Jumping jacks": "dʒˈɔmpiŋ dʒˈaks", "Mountain climbers": "mˈawntɛn klˈajmœʁs",
    "Crunchs": "kʁˈœnʃ", "Crunch": "kʁˈœnʃ", "Dips": "dˈips", "Superman": "sˈupœʁman",
    "Burpees": "bˈœʁpis", "Squats": "skwˈat", "Squat": "skwˈat", "Swing": "swˈiŋ",
    "kettlebell": "kˈɛtœlbɛl", "Goblet": "ɡˈɔblɛt", "Rowing": "ʁˈɔwiŋ", "Russian twist": "ʁˈœʃœn twˈist",
    "Curl": "kˈœʁl", "Thrusters": "tʁˈœstœʁs", "Inchworm": "ˈintʃwœʁm", "Dead bug": "dˈɛd bˈœɡ",
    "Hollow hold": "ˈɔlo ˈold", "Bird dog": "bˈœʁd dˈɔɡ", "Hip thrust": "ˈip tʁˈœst", "Toe taps": "tˈow tˈaps",
    "Criss-cross": "kʁˈis kʁˈɔs", "Teaser": "tˈizœʁ",
}
MODE_PHONEMES = True

def ids_texte(voix, t):
    """Phonèmes de toute la phrase : mots anglais pris dans PHONEMES, le reste lu par la voix française."""
    motif = re.compile(r"\b(" + "|".join(re.escape(m) for m in sorted(PHONEMES, key=len, reverse=True)) + r")\b", re.I)
    cles = {m.lower(): v for m, v in PHONEMES.items()}
    ph, i = [], 0
    def fr(x):
        for phrase in voix.phonemize(x) if x.strip(" -") else []:
            if ph: ph.append(" ")
            ph.extend(phrase)
    for m in motif.finditer(t):
        fr(t[i:m.start()])
        if ph: ph.append(" ")
        ph.extend(cles[m.group(0).lower()]); i = m.end()
    fr(t[i:])
    return voix.phonemes_to_ids(ph)

def prononcer(t):
    for a, b in sorted(PRONONCE.items(), key=lambda x: -len(x[0])):
        t = re.sub(r"\b" + re.escape(a) + r"\b", b, t)
    return t

def segments(t):
    if MODE_PHONEMES and not MODE_ANGLAIS:
        return [(t, "ph")]
    if not MODE_ANGLAIS:
        return [(prononcer(t), "fr")]
    motif = re.compile(r"\b(" + "|".join(re.escape(m) for m in sorted(ANGLAIS, key=len, reverse=True)) + r")\b")
    out, i = [], 0
    for m in motif.finditer(t):
        if t[i:m.start()].strip(): out.append((t[i:m.start()].strip(), "fr"))
        out.append((m.group(0).replace("-", " "), "en")); i = m.end()
    if t[i:].strip(): out.append((t[i:].strip(), "fr"))
    return out

def rendre(voix, locuteur, texte, phonemes=False):
    ids = []
    if phonemes:
        ids = ids_texte(voix, texte)
    else:
        for ph in voix.phonemize(texte):
            ids += voix.phonemes_to_ids(ph)
    a = voix.phoneme_ids_to_audio(ids, SynthesisConfig(speaker_id=locuteur, length_scale=0.95))
    sr = voix.config.sample_rate
    n = int(len(a) * TAUX / sr)
    a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a)
    return a / max(1e-6, float(np.abs(a).max()))

def main():
    dossier = Path(sys.argv[1])
    tout = "--tout" in sys.argv
    phrases = json.loads((RACINE / "scripts/voix/phrases.json").read_text(encoding="utf-8"))
    for nom, ((mfr, lfr), (men, len_)) in VOIX.items():
        vfr = PiperVoice.load(str(dossier / f"{mfr}.onnx"))
        ven = PiperVoice.load(str(dossier / f"{men}.onnx"))
        sortie = RACINE / "sounds/voix" / nom
        sortie.mkdir(parents=True, exist_ok=True)
        for p in phrases:
            mp3 = sortie / f"{p['fichier']}.mp3"
            if mp3.exists() and not tout:
                continue
            morceaux = []
            for t, langue in segments(p["texte"]):
                morceaux += [rendre(ven, len_, t) if langue == "en" else rendre(vfr, lfr, t, phonemes=langue == "ph"), np.zeros(int(TAUX * 0.05))]
            a = (np.concatenate(morceaux) * 0.9 * 32767).astype(np.int16)
            with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                with wave.open(tmp.name, "wb") as w:
                    w.setnchannels(1); w.setsampwidth(2); w.setframerate(TAUX); w.writeframes(a.tobytes())
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name,
                                "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5",
                                "-ac", "1", "-ar", str(TAUX), "-b:a", "40k", str(mp3)], check=True)
        print(nom, "ok")

if __name__ == "__main__":
    main()
