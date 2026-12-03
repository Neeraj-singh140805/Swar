# SETU AI Evaluation Report

- **Generated At:** 2026-12-02T14:19:58.129Z
- **Dataset Size:** 30 queries

## Dataset Intent Distribution

| Intent | Count |
| --- | ---: |
| `search_musicians` | 5 |
| `draft_collaboration_proposal` | 5 |
| `music_advice` | 5 |
| `audio_analysis` | 5 |
| `general_music_question` | 5 |
| `out_of_scope` | 5 |

---

## Provider: `google-gemini` (`gemini-2.5-flash`)

- **Status:** SKIPPED
- **Evaluated Timestamp:** 2026-12-02T14:19:47.948Z
- **Dataset Size:** 30 (0 evaluated, 30 skipped)
- **Skip Reason:** GEMINI_API_KEY environment variable is not configured; live Gemini evaluation skipped without fabricating or falling back to mock predictions.

---

## Provider: `swar-musical-intelligence` (`setu-music-core-v2`)

- **Status:** EVALUATED
- **Evaluated Timestamp:** 2026-12-02T14:19:47.948Z
- **Dataset Size:** 30 (30 evaluated, 0 skipped)

### Intent Classification Summary

| Metric | Value |
| --- | ---: |
| Accuracy | 100.00% (30/30) |
| Macro Precision | 100.00% |
| Macro Recall | 100.00% |
| Macro F1-score | 100.00% |
| Weighted Precision | 100.00% |
| Weighted Recall | 100.00% |
| Weighted F1-score | 100.00% |

### Per-Class Metrics

| Intent Class | Support | Predicted | TP | FP | FN | Precision | Recall | F1-score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `search_musicians` | 5 | 5 | 5 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `draft_collaboration_proposal` | 5 | 5 | 5 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `music_advice` | 5 | 5 | 5 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `audio_analysis` | 5 | 5 | 5 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `general_music_question` | 5 | 5 | 5 | 0 | 0 | 100.00% | 100.00% | 100.00% |
| `out_of_scope` | 5 | 5 | 5 | 0 | 0 | 100.00% | 100.00% | 100.00% |

### Confusion Matrix (Rows = Actual, Columns = Predicted)

| Actual \\ Predicted | `search_musicians` | `draft_collaboration_proposal` | `music_advice` | `audio_analysis` | `general_music_question` | `out_of_scope` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `search_musicians` | 5 | 0 | 0 | 0 | 0 | 0 |
| `draft_collaboration_proposal` | 0 | 5 | 0 | 0 | 0 | 0 |
| `music_advice` | 0 | 0 | 5 | 0 | 0 | 0 |
| `audio_analysis` | 0 | 0 | 0 | 5 | 0 | 0 |
| `general_music_question` | 0 | 0 | 0 | 0 | 5 | 0 |
| `out_of_scope` | 0 | 0 | 0 | 0 | 0 | 5 |

### Tool-Calling Evaluation

| Metric | Value |
| --- | ---: |
| Tool-Enabled Intent Examples | 10 |
| Correct Tool Selections | 10/10 (100.00%) |
| Required Parameter Extraction Accuracy | 32/32 (100.00%) |
| Observed Tool Calls | 10 |
| Invalid Tool Calls (Unknown/Schema Error) | 0/10 (0.00%) |
| False-Positive Tool Calls on Non-Tool Queries | 0/20 |
| Intent Correct & Tool/Params Succeeded | 10 |
| Intent Correct but Tool/Params Failed | 0 |

### Failed Examples (0)

No failed examples.

---
