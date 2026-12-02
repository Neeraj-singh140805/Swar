#!/usr/bin/env python3
"""
SWAR Musical Audio Analysis Engine
Extracts estimated BPM, candidate tempos, musical key (primary and relative),
spectral characteristics, and acoustic mood indicators using librosa and numpy.

Designed with rigorous scientific honesty:
- Treats BPM and key as algorithmic estimates with explicit alternatives.
- Avoids fake uncalibrated confidence percentages.
- Provides contextual musical disclaimers for human musicians.
"""

import sys
import os
import json
import warnings
warnings.filterwarnings('ignore')

import numpy as np
import librosa

# Krumhansl-Kessler Key Profiles
PITCH_CLASSES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])

# Normalize profiles
MAJOR_PROFILE = (MAJOR_PROFILE - np.mean(MAJOR_PROFILE)) / (np.std(MAJOR_PROFILE) * len(MAJOR_PROFILE))
MINOR_PROFILE = (MINOR_PROFILE - np.mean(MINOR_PROFILE)) / (np.std(MINOR_PROFILE) * len(MINOR_PROFILE))

def estimate_key(chroma_mean):
    """Correlates mean chroma vector with Krumhansl-Kessler major and minor profiles."""
    norm_chroma = (chroma_mean - np.mean(chroma_mean)) / (np.std(chroma_mean) + 1e-8)
    
    correlations = []
    for i in range(12):
        # Major correlation
        rolled_major = np.roll(MAJOR_PROFILE, i)
        r_major = np.correlate(norm_chroma, rolled_major)[0]
        correlations.append((r_major, f"{PITCH_CLASSES[i]} Major", "Major"))
        
        # Minor correlation
        rolled_minor = np.roll(MINOR_PROFILE, i)
        r_minor = np.correlate(norm_chroma, rolled_minor)[0]
        correlations.append((r_minor, f"{PITCH_CLASSES[i]} Minor", "Minor"))
        
    correlations.sort(key=lambda x: x[0], reverse=True)
    top_candidate = correlations[0]
    second_candidate = correlations[1]
    
    return {
        "estimatedKey": top_candidate[1],
        "scaleType": top_candidate[2],
        "alternativeKey": second_candidate[1],
        "relativeKeyNote": f"Top candidates: {top_candidate[1]} and {second_candidate[1]}"
    }

def analyze_audio(file_path):
    if not os.path.exists(file_path):
        return {"success": False, "error": f"Audio file not found: {file_path}"}
        
    try:
        # Get total duration first
        try:
            total_duration = float(librosa.get_duration(path=file_path))
        except Exception:
            total_duration = 0.0

        # Load up to 60 seconds of audio at standard 22050 Hz mono
        y, sr = librosa.load(file_path, sr=22050, mono=True, duration=60.0)
        
        if len(y) < sr * 0.5:
            return {
                "success": False,
                "error": "Audio snippet is too short for meaningful analysis (minimum 0.5 seconds required)."
            }
            
        # Check for near-silent audio
        rms_raw = librosa.feature.rms(y=y)[0]
        mean_rms = float(np.mean(rms_raw))
        if mean_rms < 1e-4:
            return {
                "success": False,
                "error": "Audio signal appears silent or empty."
            }

        # 1. Tempo & BPM Estimation
        onset_env = librosa.onset.onset_strength(y=y, sr=sr)
        try:
            tempos = librosa.feature.rhythm.tempo(onset_envelope=onset_env, sr=sr, aggregate=None)
            primary_bpm = round(float(np.median(tempos)), 1)
        except Exception:
            # Fallback
            tempo_track = librosa.beat.tempo(onset_envelope=onset_env, sr=sr)
            primary_bpm = round(float(np.atleast_1d(tempo_track)[0]), 1)
            
        # Candidate alternative tempos (half-time / double-time / plausible meter)
        candidate_bpms = [primary_bpm]
        half_bpm = round(primary_bpm / 2.0, 1)
        double_bpm = round(primary_bpm * 2.0, 1)
        
        if 40.0 <= half_bpm <= 120.0 and half_bpm not in candidate_bpms:
            candidate_bpms.append(half_bpm)
        if 90.0 <= double_bpm <= 220.0 and double_bpm not in candidate_bpms:
            candidate_bpms.append(double_bpm)

        # 2. Key Estimation via Chroma CQT / STFT
        try:
            chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
        except Exception:
            chroma = librosa.feature.chroma_stft(y=y, sr=sr)
            
        chroma_mean = np.mean(chroma, axis=1)
        key_data = estimate_key(chroma_mean)
        
        # 3. Spectral Features (Timbre, Centroid, Rolloff, Energy)
        centroid = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)[0]))
        rolloff = float(np.mean(librosa.feature.spectral_rolloff(y=y, sr=sr, roll_percent=0.85)[0]))
        zcr = float(np.mean(librosa.feature.zero_crossing_rate(y=y)[0]))

        # Dynamic Energy categorization
        if mean_rms < 0.04:
            energy_label = "Subdued / Intimate"
        elif mean_rms < 0.12:
            energy_label = "Balanced / Mid-Energy"
        else:
            energy_label = "High / Driving"

        # Tonal Brightness categorization
        if centroid < 1600:
            timbre_label = "Warm & Deep (Low Centroid)"
        elif centroid < 3000:
            timbre_label = "Balanced & Natural"
        else:
            timbre_label = "Bright & Crisp (High Centroid)"

        # Suggest musical mood tags based on acoustic markers
        mood_tags = []
        if key_data["scaleType"] == "Minor":
            if mean_rms < 0.06:
                mood_tags.extend(["Melancholic", "Contemplative", "Sufi / Ghazal"])
            else:
                mood_tags.extend(["Dramatic", "Intense", "Cinematic Indie"])
        else:
            if mean_rms < 0.06:
                mood_tags.extend(["Serene", "Acoustic Folk", "Mellow"])
            else:
                mood_tags.extend(["Uplifting", "Vibrant", "Pop / Fusion"])

        if primary_bpm > 125:
            mood_tags.append("Upbeat Rhythm")
        elif primary_bpm < 85:
            mood_tags.append("Slow Ballad / Rubato")
        else:
            mood_tags.append("Mid-Tempo Groove")

        # Audio Duration to report
        duration_reported = round(total_duration if total_duration > 0 else (len(y) / sr), 1)
        analyzed_window = round(min(duration_reported, 60.0), 1)

        result = {
            "success": True,
            "filename": os.path.basename(file_path),
            "durationSeconds": duration_reported,
            "analyzedDurationSeconds": analyzed_window,
            "bpm": {
                "estimated": primary_bpm,
                "candidateAlternatives": candidate_bpms,
                "confidenceDescription": "Tempo estimated via onset envelope autocorrelation across the analyzed window."
            },
            "key": {
                "estimated": key_data["estimatedKey"],
                "scaleType": key_data["scaleType"],
                "alternative": key_data["alternativeKey"],
                "note": key_data["relativeKeyNote"]
            },
            "acousticProfile": {
                "energy": energy_label,
                "timbre": timbre_label,
                "meanRmsEnergy": round(mean_rms, 4),
                "spectralCentroidHz": round(centroid, 1),
                "spectralRolloffHz": round(rolloff, 1),
                "zeroCrossingRate": round(zcr, 4)
            },
            "moodTags": mood_tags,
            "disclaimer": "Musical features (BPM, Key, Mood) are computational estimates derived from the analyzed window. Actual musical perception may vary, particularly for rubato, classical Indian ragas, microtonal tunings, or polyrhythmic passages. Always trust your ears and studio reference."
        }
        return result

    except Exception as e:
        return {
            "success": False,
            "error": f"Audio processing failed: {str(e)}"
        }

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({"success": False, "error": "No audio file path provided."}))
        sys.exit(1)
        
    target_path = sys.argv[1]
    output = analyze_audio(target_path)
    print(json.dumps(output))
