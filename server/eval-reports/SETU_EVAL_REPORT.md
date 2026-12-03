# SETU AI Evaluation Report

- **Generated At:** 2026-12-02T14:19:47.729Z
- **Dataset Size:** 120 queries

## Dataset Intent Distribution

| Intent | Count |
| --- | ---: |
| `search_musicians` | 24 |
| `draft_collaboration_proposal` | 20 |
| `music_advice` | 20 |
| `audio_analysis` | 20 |
| `general_music_question` | 20 |
| `out_of_scope` | 16 |

---

## Provider: `google-gemini` (`gemini-2.5-flash`)

- **Status:** SKIPPED
- **Evaluated Timestamp:** 2026-12-02T14:19:19.719Z
- **Dataset Size:** 120 (0 evaluated, 120 skipped)
- **Skip Reason:** GEMINI_API_KEY environment variable is not configured; live Gemini evaluation skipped without fabricating or falling back to mock predictions.

---

## Provider: `swar-musical-intelligence` (`setu-music-core-v2`)

- **Status:** EVALUATED
- **Evaluated Timestamp:** 2026-12-02T14:19:19.719Z
- **Dataset Size:** 120 (120 evaluated, 0 skipped)

### Intent Classification Summary

| Metric | Value |
| --- | ---: |
| Accuracy | 100.00% (120/120) |
| Macro Precision | 100.00% |
| Macro Recall | 100.00% |
| Macro F1-score | 100.00% |
| Weighted Precision | 100.00% |
| Weighted Recall | 100.00% |
| Weighted F1-score | 100.00% |

### Per-Class Metrics

| Intent Class | Support | Predicted | TP | FP | FN | Precision | Recall | F1-score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `search_musicians` | 24 | 24 | 24 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `draft_collaboration_proposal` | 20 | 20 | 20 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `music_advice` | 20 | 20 | 20 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `audio_analysis` | 20 | 20 | 20 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `general_music_question` | 20 | 20 | 20 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `out_of_scope` | 16 | 16 | 16 | 0 | 0 | 100.00% | 100.00% | 100.00% |

### Confusion Matrix (Rows = Actual, Columns = Predicted)

| Actual \\ Predicted | `search_musicians` | `draft_collaboration_proposal` | `music_advice` | `audio_analysis` | `general_music_question` | `out_of_scope` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `search_musicians` | 24 | 0 | 0 | 0 | 0 | 0 |
| `draft_collaboration_proposal` | 0 | 20 | 0 | 0 | 0 | 0 |
| `music_advice` | 0 | 0 | 20 | 0 | 0 | 0 |
| `audio_analysis` | 0 | 0 | 0 | 20 | 0 | 0 |
| `general_music_question` | 0 | 0 | 0 | 0 | 20 | 0 |
| `out_of_scope` | 0 | 0 | 0 | 0 | 0 | 16 |

### Tool-Calling Evaluation

| Metric | Value |
| --- | ---: |
| Tool-Enabled Intent Examples | 44 |
| Correct Tool Selections | 44/44 (100.00%) |
| Required Parameter Extraction Accuracy | 87/87 (100.00%) |
| Observed Tool Calls | 44 |
| Invalid Tool Calls (Unknown/Schema Error) | 0/44 (0.00%) |
| False-Positive Tool Calls on Non-Tool Queries | 0/76 |
| Intent Correct & Tool/Params Succeeded | 44 |
| Intent Correct but Tool/Params Failed | 0 |

### Failed Examples (0)

No failed examples.

---
