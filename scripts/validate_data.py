#!/usr/bin/env python3
"""Validate docs/data.json for the public dashboard.

The dashboard reads these top-level keys:
  meta, goals, scans are required (app.js throws if they are missing).
  program, fuel, lifts, and labs are optional sections; when present they
  must be the types those renderers accept.

Scans must be a non-empty array, and every scan needs a real YYYY-MM-DD date.
Optional scans[].conditions is { fasted, offProtocol, note }. Leave it off
when the conditions were not recorded. Do not invent it.
Optional program.phases is a list of { id, name, start, end|null, plannedEnd?,
checkpoints?: [{ date, label }], note? }. Dates only. Do not put scan values there.
Medication fields are not part of the public program card.
"""

from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "docs" / "data.json"
DATE_RE_LEN = 10
MEDICATION_KEYS = ("medication", "medicationStartDate", "medicationNote")
CONDITION_KEYS = ("fasted", "offProtocol", "note")
PHASE_KEYS = ("id", "name", "start", "end", "plannedEnd", "checkpoints", "note")
CHECKPOINT_KEYS = ("date", "label")
CLOCK_RE_LEN = 5


def fail(message: str) -> None:
    print(f"data.json: {message}", file=sys.stderr)
    sys.exit(1)


def require_dict(value, label: str) -> dict:
    if not isinstance(value, dict):
        fail(f"{label} must be an object")
    return value


def require_list(value, label: str) -> list:
    if not isinstance(value, list):
        fail(f"{label} must be an array")
    return value


def valid_date(value) -> bool:
    if not isinstance(value, str) or len(value) != DATE_RE_LEN:
        return False
    if value[4] != "-" or value[7] != "-":
        return False
    try:
        year, month, day = (int(value[0:4]), int(value[5:7]), int(value[8:10]))
        dt.date(year, month, day)
    except ValueError:
        return False
    return f"{year:04d}-{month:02d}-{day:02d}" == value


def valid_clock(value) -> bool:
    if not isinstance(value, str) or len(value) != CLOCK_RE_LEN:
        return False
    if value[2] != ":":
        return False
    try:
        hour, minute = int(value[0:2]), int(value[3:5])
    except ValueError:
        return False
    return 0 <= hour <= 23 and 0 <= minute <= 59 and f"{hour:02d}:{minute:02d}" == value


def validate_phases(program: dict) -> None:
    if "phases" not in program:
        return
    phases = require_list(program["phases"], "program.phases")
    seen = set()
    for index, phase in enumerate(phases):
        label = f"program.phases[{index}]"
        if not isinstance(phase, dict):
            fail(f"{label} must be an object")
        extra = sorted(set(phase) - set(PHASE_KEYS))
        if extra:
            fail(f"{label} has unknown keys: {', '.join(extra)}")
        phase_id = phase.get("id")
        if not isinstance(phase_id, str) or not phase_id.strip():
            fail(f"{label}.id must be a non-empty string")
        if phase_id in seen:
            fail(f"{label}.id is duplicated")
        seen.add(phase_id)
        name = phase.get("name")
        if not isinstance(name, str) or not name.strip():
            fail(f"{label}.name must be a non-empty string")
        if not valid_date(phase.get("start")):
            fail(f"{label}.start must be a YYYY-MM-DD date")
        if "end" in phase and phase["end"] is not None and not valid_date(phase["end"]):
            fail(f"{label}.end must be a YYYY-MM-DD date or null")
        if isinstance(phase.get("end"), str) and phase["end"] < phase["start"]:
            fail(f"{label}.end is before start")
        if "plannedEnd" in phase:
            if not valid_date(phase["plannedEnd"]):
                fail(f"{label}.plannedEnd must be a YYYY-MM-DD date")
            if phase["plannedEnd"] < phase["start"]:
                fail(f"{label}.plannedEnd is before start")
        if "note" in phase and not isinstance(phase["note"], str):
            fail(f"{label}.note must be a string")
        if "checkpoints" not in phase:
            continue
        checkpoints = require_list(phase["checkpoints"], f"{label}.checkpoints")
        for cp_index, checkpoint in enumerate(checkpoints):
            cp_label = f"{label}.checkpoints[{cp_index}]"
            if not isinstance(checkpoint, dict):
                fail(f"{cp_label} must be an object")
            cp_extra = sorted(set(checkpoint) - set(CHECKPOINT_KEYS))
            if cp_extra:
                fail(f"{cp_label} has unknown keys: {', '.join(cp_extra)}")
            if not valid_date(checkpoint.get("date")):
                fail(f"{cp_label}.date must be a YYYY-MM-DD date")
            if checkpoint["date"] < phase["start"]:
                fail(f"{cp_label}.date is before the phase start")
            cp_name = checkpoint.get("label")
            if not isinstance(cp_name, str) or not cp_name.strip():
                fail(f"{cp_label}.label must be a non-empty string")


def validate_scan_time_target(goals: dict) -> None:
    targets = goals.get("targets")
    if not isinstance(targets, dict):
        return
    if "scanTimeTarget" in targets and not valid_clock(targets["scanTimeTarget"]):
        fail("goals.targets.scanTimeTarget must be HH:MM")
    if "scanTimeWindowStart" in targets and not valid_clock(targets["scanTimeWindowStart"]):
        fail("goals.targets.scanTimeWindowStart must be HH:MM")
    if "scanTimeTargetFrom" in targets and not valid_date(targets["scanTimeTargetFrom"]):
        fail("goals.targets.scanTimeTargetFrom must be a YYYY-MM-DD date")
    start = targets.get("scanTimeWindowStart")
    end = targets.get("scanTimeTarget")
    if valid_clock(start) and valid_clock(end) and start > end:
        fail("goals.targets.scanTimeWindowStart is after scanTimeTarget")


def validate_conditions(scan: dict, index: int) -> None:
    if "conditions" not in scan:
        return
    cond = scan["conditions"]
    label = f"scans[{index}].conditions"
    if not isinstance(cond, dict):
        fail(f"{label} must be an object")
    extra = sorted(set(cond) - set(CONDITION_KEYS))
    if extra:
        fail(f"{label} has unknown keys: {', '.join(extra)}")
    for key in ("fasted", "offProtocol"):
        if key in cond and cond[key] not in (True, False, None):
            fail(f"{label}.{key} must be true, false, or null")
    if "note" in cond and not isinstance(cond["note"], str):
        fail(f"{label}.note must be a string")


def main() -> None:
    if not DATA_PATH.is_file():
        fail(f"missing {DATA_PATH}")
    try:
        data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        fail(f"invalid JSON ({exc})")

    if not isinstance(data, dict):
        fail("top-level value must be an object")

    meta = require_dict(data.get("meta"), "meta")
    ref = require_dict(meta.get("visceralReference"), "meta.visceralReference")
    for key in ("healthy", "excess", "higherRisk"):
        if not isinstance(ref.get(key), str) or not ref[key].strip():
            fail(f"meta.visceralReference.{key} must be a non-empty string")
    if "devices" in meta:
        require_list(meta["devices"], "meta.devices")
    if "subject" in meta and not isinstance(meta["subject"], dict):
        fail("meta.subject must be an object")

    goals = require_dict(data.get("goals"), "goals")
    if "items" in goals:
        require_list(goals["items"], "goals.items")
    if "notes" in goals:
        require_list(goals["notes"], "goals.notes")
    if "targets" in goals and not isinstance(goals["targets"], dict):
        fail("goals.targets must be an object")
    validate_scan_time_target(goals)

    scans = require_list(data.get("scans"), "scans")
    if not scans:
        fail("scans must be a non-empty array")
    for index, scan in enumerate(scans):
        if not isinstance(scan, dict):
            fail(f"scans[{index}] must be an object")
        if not valid_date(scan.get("date")):
            fail(f"scans[{index}] must have a YYYY-MM-DD date")
        validate_conditions(scan, index)

    if "program" in data:
        program = require_dict(data["program"], "program")
        for key in MEDICATION_KEYS:
            if key in program:
                fail(f"program.{key} must not be published")
        validate_phases(program)
    for key in ("fuel", "lifts", "labs"):
        if key in data:
            require_list(data[key], key)

    print(
        f"data.json ok: {len(scans)} scans, "
        f"keys {', '.join(sorted(data))}"
    )


if __name__ == "__main__":
    main()
