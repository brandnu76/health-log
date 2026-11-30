# Consensus protocol (active)

Active block: **28 Sep 2026 – 19 Dec 2026** (12 weeks). Seeded from Council review of 19 Sep Fitdays+ scan and 23 Sep Privia labs (A1c 5.9, fasting glucose 85). Revisit at week 12 A1c recheck or sooner if lean markers slip.

This is a personal tracking protocol, not a prescription.

1. **A1c lever:** No rice, bread, pasta, cakes, pies, soda, juice, or sweet tea. Optional starch only after a lift (4–6 oz sweet potato or ¾ cup berries). Zero starch on rest days.
2. **Protein:** 160–180 g/day, every day. Do not cut protein to go low-carb.
3. **Training:** Mon Lift A / Wed Lift B / Fri Lift C. Tempo 3-1-1 on grinds. Leave 2 reps in the tank. Log load × sets × reps on the Daily log page.
4. **Walks:** Tue / Thu / Sat, 30–40+ min. Total walking ≥150 min/week. Lifting does not replace this.
5. **Deficit rule:** Hold a mild cut only while lifts hold or improve. If lifts stall *and* muscle/LBM drifts down 2+ weeks, pause cut 2–3 weeks.
6. **Weekly loss cap:** ≤1.0–1.5 lb/week average. Faster than that for 2+ weeks → add food, not more cardio.
7. **Sleep:** CPAP every night.
8. **Supplements:** Creatine 5 g, whey as needed for protein, omega-3, vitamin D (dose per clinician).
9. **Scan cadence:** Same scale, weekly or every 2 weeks. Compare averages, not single days. Saturday morning, after waking and the bathroom, before food or coffee. The clock was about 6:30 AM through 2026-11-27, and about 8:30–9:00 AM Eastern from 2026-11-28. When you know the conditions, log `scans[].conditions` on that day's object in `docs/data.json` (`fasted`, `offProtocol`, `note`). Leave the object out when you do not. Do not estimate it.
10. **Waist / visceral:** Beat scale weight. Saturday morning, at the navel, after a relaxed exhale, record waist as `scans[].waistIn` (inches) on that day's scan in `docs/data.json`. Leave it out when it was not measured. Height is stored once as `meta.subject.heightIn` (67). The waist-to-height goal is `goals.targets.whtrTarget` (0.5). Target waist inches = height × that goal. Do not hardcode either number in the dashboard.
11. **Labs with clinician:** Repeat A1c around 16–23 Dec. Do not treat the 23 Sep B/C ratio flag or CBC color bars as disease — clinician already signed those as normal.
12. **Discard:** 140 lb device “ideal weight.”
13. **Log:** Use `docs/log.html` daily. Data lives on-device until you export JSON or paste markdown into `lifts/`.
14. **Fuel:** Cronometer weekly export (daily-nutrition CSV or summary screenshot) every Saturday with the scan. Protein band 140–180 g/day; under 5 logged days = low confidence. See `fuel/README.md`.
15. **Lifts:** Hevy weekly export (CSV or week screenshot) every Saturday with the scan. Put implement weight and tempo in Hevy exercise notes. A main lift with no progress for 3 weeks is flagged: check food, sleep, and recovery first, then apply rule 5. See `lifts/README.md`.
