"""Génère les voix enregistrées de l'appli (sounds/voix/<voix>/<clé>.mp3) avec Piper.

Voix (modèles libres, https://huggingface.co/rhasspy/piper-voices) :
  lea    : fr_FR-siwis-medium  (données SIWIS, CC BY 4.0)
  pierre : fr_FR-upmc-medium, locuteur « pierre » (données UPMC/MaryTTS, CC BY-SA 4.0)

Usage :
  pip install piper-tts
  python3 -m piper.download_voices --data-dir /tmp/voix fr_FR-siwis-medium fr_FR-upmc-medium
  node scripts/voix/phrases.js          # met à jour phrases.json
  python3 scripts/voix/generer.py /tmp/voix
Seuls les fichiers manquants sont créés (ajouter --tout pour tout refaire).
"""
import json, subprocess, sys, tempfile, wave
from pathlib import Path
from piper import PiperVoice, SynthesisConfig

RACINE = Path(__file__).resolve().parents[2]
VOIX = {
    "lea": ("fr_FR-siwis-medium", None),
    "pierre": ("fr_FR-upmc-medium", 1),
}
# Prononciation : orthographe « à la française » des mots anglais, pour la synthèse seulement
PRONONCE = {
    "Jumping jacks": "Djompingue djacks", "Burpees": "Beurpize", "Mountain climbers": "Maoun-tine claïmeurze",
    "Skaters": "Skèïteurze", "Swing": "Souingue", "kettlebell": "kètelbèle", "Kettlebell": "Kètelbèle",
    "Russian twist": "Rachane touiste", "Floor press": "Flor prèsse", "Thrusters": "Freusteurze",
    "Pull apart": "Poul apart", "Curl": "Keurl", "Dead bug": "Dèd beug", "Hollow hold": "Holo hold",
    "Inchworm": "Inch-oueurm", "Bird dog": "Beurd dog", "Superman": "Supèrmane", "Toe taps": "To tapse",
    "Criss-cross": "Crisse crosse", "Teaser": "Tizeur", "Step-up": "Stèp eup", "Up-down": "Eup daoun",
    "Goblet squat": "Goblète scouate", "squat": "scouate", "Squat": "Scouate", "Squats": "Scouates",
    "Rowing": "Rowingue", "Hip thrust": "Hip freust", "Pike": "Païke", "Dips": "Dipse", "Taps": "Tapse",
}

def prononcer(t):
    for a, b in sorted(PRONONCE.items(), key=lambda x: -len(x[0])):
        t = t.replace(a, b)
    return t

def main():
    dossier = Path(sys.argv[1])
    tout = "--tout" in sys.argv
    phrases = json.loads((RACINE / "scripts/voix/phrases.json").read_text(encoding="utf-8"))
    for nom, (modele, locuteur) in VOIX.items():
        voix = PiperVoice.load(str(dossier / f"{modele}.onnx"))
        cfg = SynthesisConfig(speaker_id=locuteur, length_scale=0.95)
        sortie = RACINE / "sounds/voix" / nom
        sortie.mkdir(parents=True, exist_ok=True)
        for p in phrases:
            mp3 = sortie / f"{p['fichier']}.mp3"
            if mp3.exists() and not tout:
                continue
            with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                with wave.open(tmp.name, "wb") as w:
                    voix.synthesize_wav(prononcer(p["texte"]), w, syn_config=cfg)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name,
                                "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5",
                                "-ac", "1", "-ar", "24000", "-b:a", "40k", str(mp3)], check=True)
        print(nom, "ok")

if __name__ == "__main__":
    main()
