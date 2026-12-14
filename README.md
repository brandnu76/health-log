# Brandon's Health Log

Private progress log for Fitdays+ body-composition trends, lift notes, meals, and Council of Health analyses.

**© 2026 Brandon Carroll. All rights reserved.** See [`LICENSE`](LICENSE). No permission is granted to copy, scrape, republish, or redistribute this work without prior written permission.

**Not a medical record. Not a diagnosis.** Fitdays+ is a consumer BIA trend tool, not DEXA.

## Dashboard

- Scans: https://brandnu76.github.io/health-log/
- Daily workout + plate log: https://brandnu76.github.io/health-log/log.html

Static UI in [`docs/`](docs/). Scans are driven by `docs/data.json`. The phone logger saves locally. Days land in [`logs/daily.json`](logs/daily.json) when pasted here and committed — no token on the phone.

### Local preview

```bash
cd docs && python3 -m http.server 8080
# open http://localhost:8080/
# log page: http://localhost:8080/log.html
```

### GitHub Pages

Settings → Pages → Deploy from a branch → `main` / `/docs`.

### Saturday scan fields in `data.json`

Log the Fitdays+ scan in `scans/` and on that day's object in `docs/data.json`. Leave unknown values out. Do not estimate them.

- `scans[].waistIn` — waist circumference in inches. Saturday morning, at the navel, after a relaxed exhale. Omit or `null` when not measured. First reading: 36.625 on 2026-10-03.
- `meta.subject.heightIn` — standing height in inches (`67`). One fact for the subject, not copied onto each scan. Waist-to-height ratio, FFMI, and FMI all use it.
- `goals.targets.whtrTarget` — waist-to-height goal (`0.5`). Target waist inches = height × this value.
- `scans[].scanTime` — optional local time of the scan, 24-hour `HH:MM`. Leave it out when the time was not recorded. Logged times: 2026-10-17 `09:12`, 2026-10-24 `09:47`.
- `goals.targets.scanTimeTarget` — end of the current scan window (`09:00`). `scanTimeWindowStart` is the start (`08:30`). `scanTimeTargetFrom` (`2026-11-28`) is the first date that window applies. The dashboard notes when the latest scan on the selected scale falls outside the window for that scan's date. Scans before `scanTimeTargetFrom` are still compared with the earlier 06:30 target, so they are not relabeled against 08:30–09:00.
- `scans[].conditions` — optional. Leave the whole object out when the conditions were not recorded. Do not guess, and do not change the measured numbers to explain a reading. The Saturday scan log should add this on the same day's object in `docs/data.json` when you know it.

```json
"conditions": { "fasted": false, "offProtocol": true, "note": "After breakfast" }
```

  - `fasted` — `true`, `false`, or `null` when unknown. Omit the key for the same meaning as `null`.
  - `offProtocol` — `true` when this scan should not drive the trend (food, fluid, salt, time of day, or anything else off the morning protocol). `false` when it was on protocol. `null` or omitted when unknown. Only `true` drops the scan from the EWMA line and from Pace & ETA. The point stays on the chart, hollow and faded.
  - `note` — short string. Omit it when there is nothing to add.

The conditions check uses the same dated windows. Through 2026-11-27 the window is 6:30 AM. From 2026-11-28 it is 8:30–9:00 AM, read from `scanTimeWindowStart` and `scanTimeTarget` when `scanTimeTargetFrom` is set. A scan with unknown conditions whose `scanTime` is more than 90 minutes outside that scan's window shows "Check conditions". `offProtocol: true` shows "Off protocol". Neither badge is a warning color.

### Phases in `program.phases`

Optional list on `program`. Dates only. Do not put scan numbers here, and do not remove the array when appending a Saturday scan.

Each phase: `id`, `name`, `start`, `end` (`null` while it is open), optional `plannedEnd`, optional `checkpoints` (`date`, `label`), optional `note`.

The dashboard marks each start, and each end, on the trend charts, and keeps the scale-switch line. The Phases & experiments card compares the first full scan on the selected scale on or after the start with the last full scan inside the phase. It does not mix Fitdays+ with the segmental scale. Block 2 — Lean Build is logged as 2026-11-23 through 2026-12-11 (planned through 2027-01-01). That end date is inferred because the EMS experiment replaced lifting from the 2026-12-12 baseline; confirm it. EMS-only runs 2026-12-12 through a planned end of 2027-02-06, with a midpoint retest on 2027-01-09.

Week-over-week changes for weight, body fat %, fat mass, lean / fat-free mass, muscle, and visceral are labeled "within typical scale noise" or "beyond typical noise". The band is the median absolute scan-to-scan change on that scale once it has at least 4 scans. Fitdays+ and the segmental scale are never mixed. With fewer than 4 scans the dashboard uses planning heuristics for consumer BIA (body fat 1.0 pt, fat and lean mass 1.5 lb, muscle mass 1.5 lb, weight 2.0 lb, visceral 1 level). Those are not device specs, and the caption says so.

FFMI is the scan's `lbm` in kilograms divided by height in meters squared. FMI is `fatMass` in kilograms divided by height in meters squared. Both are BIA trends, not DEXA. Scans missing `lbm` (or `fatFreeMass` when `lbm` is absent) or `fatMass` are skipped and left blank.

### Scale switch (2026-11-06)

Fitdays+ (foot-only BIA, `device: "fitdays"`) ends with the 2026-11-01 scan. A segmental scale, brand not recorded (`device: "segmental"`), is the current scale from 2026-11-06. The 2026-11-05 22:33 reading was an evening test and is not a scan. The first official reading is the Saturday 2026-11-07 morning scan.

Every scan has a `device` field. Composition charts, what moved, loss quality, the lean floor, smoothed trends, the stall check, and goal pace use one device at a time. They open on the current scale. Fitdays+ is the earlier series, on the scale toggle. Weight and waist stay continuous, with a marker on 2026-11-06. A scale with too few scans says so instead of computing.

Optional segmental-scale fields. Leave unknown values out. Do not estimate them. Do not copy Fitdays+ numbers into these fields.

- `fatFreeMass` — fat-free mass in lb. The dashboard reads this as lean body mass when `lbm` is absent.
- `skeletalMuscleMass` — skeletal muscle mass in lb (not `skeletalMusclePct`, and not `muscleMass`).
- `bodyCellMass` — body cell mass in lb.
- `minerals` — mineral mass in lb (not `bone`).
- `intracellularWater`, `extracellularWater` — water mass in lb. Optional `intracellularWaterPct` and `extracellularWaterPct`.
- `heartRate` — the scale's heart-rate reading in bpm.
- Segmental muscle and fat, in lb, plus optional percent: `leftArmMuscle`, `leftArmFat`, `rightArmMuscle`, `rightArmFat`, `leftLegMuscle`, `leftLegFat`, `rightLegMuscle`, `rightLegFat`, `trunkMuscle`, `trunkFat`, and the same names with a `Pct` suffix.
- `subqFatMass` — subcutaneous fat mass in lb. `subqFat` stays the percent.
- `waistHipRatio` — the scale's waist-hip ratio. Not a tape waist. Do not copy it into `waistIn`.
- `smqi` — skeletal muscle quality index, as printed. Leave it out when the scale did not show it.
- `healthScore` — the scale's health score, as printed. Leave it out when the scale did not show it.

### Labs in `data.json`

Top-level `labs` array. It currently holds the VA Blue Button draws (`source` `VA`) copied from the printed report, including string results, null reference bounds, report flags, and draw notes. Missing `labs` is the same as `[]`: the dashboard shows an empty state and does not error. Do not estimate or recompute values. When appending a Saturday scan, leave `labs` as it is. Do not copy lab numbers onto scans. Add a draw only from a printed report.

Each entry:

- `date` — draw date, `YYYY-MM-DD`
- `source` — where the report came from, such as `VA`
- `note` — optional note printed with that draw. Omit it when the report has none.
- `markers[]` — `name`, `origName`, `value`, `unit`, `refLow`, `refHigh`, `flag` exactly as printed. `value` may be a number or a string such as `NEGATIVE` or `<0.10`. A bound the report does not print is `null`. `flag` is the report flag (`High`, `Low`) or `null`.

The dashboard compares a numeric value only to the low and high stored on that result. String values are shown as printed. HbA1c and glucose also show the published ADA bands, labeled as general reference, not a diagnosis. The section shows the latest result for the key metabolic markers and keeps the full history collapsed. Dots on the weight chart appear only when a draw date sits inside the dates already plotted there. The section is not a diagnosis and does not advise on medication.

## How to read this

- `scans/` — raw metrics, same fields every time
- `council/` — full Council write-ups for a given scan or lab date
- `progress.md` — newest-first changelog of deltas that matter
- `PROFILE.md` — goals, training, nutrition stance
- `PROTOCOL.md` — current 12-week consensus protocol
- `logs/` — daily meal and lift JSON (GitHub copy)
- `lifts/` — optional markdown backups of logged days, plus weekly Hevy strength summaries (optional; see [`lifts/README.md`](lifts/README.md))
- `fuel/` — Cronometer weekly nutrition summaries (optional; see [`fuel/README.md`](fuel/README.md))
- `docs/` — visual dashboard + daily logger
- `LICENSE` — all rights reserved

## Rules

- Track **LBM** and **muscle mass** as separate fields; never mix labels across dates.
- Ignore scale “ideal weight.”
- Prefer waist + visceral + fat mass + lifts over scale theater.
- Same scan conditions when possible: morning, post-bathroom, pre-food/coffee.
- Daily log is for the 12-week A1c block (plate checks, walks, Lift A/B/C). It is not a calorie tracker.
- Do not put personal access tokens in the repo or on the logger page.
