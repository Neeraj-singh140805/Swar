import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

export interface AudioAnalysisResult {
  success: boolean;
  filename?: string;
  durationSeconds?: number;
  analyzedDurationSeconds?: number;
  bpm?: {
    estimated: number;
    candidateAlternatives: number[];
    confidenceDescription: string;
  };
  key?: {
    estimated: string;
    scaleType: string;
    alternative: string;
    note: string;
  };
  acousticProfile?: {
    energy: string;
    timbre: string;
    meanRmsEnergy: number;
    spectralCentroidHz: number;
    spectralRolloffHz: number;
    zeroCrossingRate: number;
  };
  moodTags?: string[];
  disclaimer?: string;
  error?: string;
}

export class AudioAnalysisService {
  private static MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB max
  private static SCRIPT_PATH = path.resolve(__dirname, '../scripts/analyze_audio.py');

  /**
   * Validates file headers/magic bytes to ensure genuine audio (WAV or MP3).
   * Explicitly detects and rejects M4A/AAC and corrupted streams.
   */
  public static validateAudioFile(filePath: string): { valid: boolean; format?: 'wav' | 'mp3'; error?: string } {
    if (!fs.existsSync(filePath)) {
      return { valid: false, error: 'File does not exist.' };
    }

    const stats = fs.statSync(filePath);
    if (stats.size > this.MAX_FILE_SIZE) {
      return { valid: false, error: `File size (${(stats.size / (1024 * 1024)).toFixed(1)}MB) exceeds maximum allowed limit of 15MB.` };
    }

    if (stats.size < 1024) {
      return { valid: false, error: 'File is too small to be a valid audio recording.' };
    }

    const buffer = Buffer.alloc(12);
    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buffer, 0, 12, 0);
    fs.closeSync(fd);

    // Check WAV: RIFF....WAVE
    const isRiff = buffer.toString('ascii', 0, 4) === 'RIFF';
    const isWave = buffer.toString('ascii', 8, 12) === 'WAVE';
    if (isRiff && isWave) {
      return { valid: true, format: 'wav' };
    }

    // Check MP3: ID3v2 tag (ID3...) or MPEG Frame Sync (0xFF followed by 0xFB/F3/F2/FA)
    const isId3 = buffer.toString('ascii', 0, 3) === 'ID3';
    const isMpegFrameSync = buffer[0] === 0xFF && (buffer[1] & 0xE0) === 0xE0;
    if (isId3 || isMpegFrameSync) {
      return { valid: true, format: 'mp3' };
    }

    // Check for M4A / MP4 (ftypM4A, ftypmp42, etc.)
    const boxType = buffer.toString('ascii', 4, 8);
    if (boxType === 'ftyp') {
      return {
        valid: false,
        error: 'M4A/AAC format is not currently supported for deep harmonic analysis. Please provide standard WAV or MP3 files.'
      };
    }

    return {
      valid: false,
      error: 'Unrecognized audio format. SWAR audio intelligence natively supports WAV and MP3 audio files.'
    };
  }

  /**
   * Executes the Python Librosa audio analysis engine and returns structured analysis data.
   */
  public static async analyze(filePath: string): Promise<AudioAnalysisResult> {
    const validation = this.validateAudioFile(filePath);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error || 'Invalid audio file.'
      };
    }

    return new Promise((resolve) => {
      const pythonProcess = spawn('python3', [this.SCRIPT_PATH, filePath], {
        timeout: 30000 // 30s timeout
      });

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      pythonProcess.on('error', (err) => {
        resolve({
          success: false,
          error: `Audio analysis worker failure: ${err.message}`
        });
      });

      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          return resolve({
            success: false,
            error: `Audio analysis process failed (code ${code}): ${stderr || stdout || 'Unknown error'}`
          });
        }

        try {
          // Parse stdout
          const result = JSON.parse(stdout.trim());
          resolve(result);
        } catch (parseErr) {
          resolve({
            success: false,
            error: `Failed to parse audio analysis output: ${stdout || stderr}`
          });
        }
      });
    });
  }
}
