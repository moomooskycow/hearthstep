"""Audit the checkout offline with Python 3.11+. Use --list for the witness index."""
import argparse
from pathlib import Path
import re
import tomllib


def promises(path):
    # Match internal/intent.Parse for studio files. Only the first list counts.
    text = path.read_text(encoding="utf-8")
    if not text.startswith("# "):
        raise ValueError("expected a domain heading")
    body = text.partition("\n")[2]
    section = re.split(r"^## (?!Promises$)", body, 1, flags=re.M)[0]
    section = re.split(r"^## Promises$", section, flags=re.M)[-1]
    numbers = re.findall(r"^([0-9]{1,4})\. +\S", section, re.M)
    bullets = re.findall(r"^- +\S", section, re.M)
    if numbers and bullets:
        raise ValueError("mixed numbered and bulleted promises")
    if numbers:
        ids = list(map(int, numbers))
        if 0 in ids or len(ids) != len(set(ids)):
            raise ValueError("promise numbers must be unique and positive")
        return ids
    if not body.strip():
        raise ValueError("empty domain")
    return range(1, len(bullets) + 1) if bullets else [1]


def walk(path):
    text = path.read_text(encoding="utf-8")
    header, end, body = text.removeprefix("+++\n").partition("\n+++\n")
    if not text.startswith("+++\n") or not end:
        raise ValueError("expected +++ TOML front matter")
    meta = tomllib.loads(header)
    tier, ids = meta.get("schedule"), meta.get("verifies")
    if tier not in ("daily", "every-2d", "weekly"):
        raise ValueError("invalid schedule")
    if not isinstance(ids, list) or not ids or not all(isinstance(i, str) for i in ids):
        raise ValueError("verifies must list explicit promise IDs")
    if len(ids) != len(set(ids)):
        raise ValueError("duplicate promise in verifies")
    story, _, observer = body.partition("\n## Observer\n")
    title, _, brief = story.strip().partition("\n")
    if not title.startswith("# ") or not brief.strip() or not observer.strip():
        raise ValueError("missing visitor story or observer instructions")
    return tier, ids


def audit(root, listing=False):
    index = {}
    errors = []
    for path in sorted((root / "intent").glob("*.md")):
        try:
            for n in promises(path):
                index[f"{path.stem}/{n}"] = []
        except (ValueError, OSError) as error:
            errors.append(f"{path.name} — {error}")
    walks = sorted((root / "automations/simulacra").glob("*.md"))
    for path in walks:
        try:
            tier, ids = walk(path)
            for key in ids:
                if key not in index:
                    errors.append(f"{path.name} — unknown promise {key}")
                else:
                    index[key].append(f"{path.stem} ({tier})")
        except (ValueError, OSError) as error:
            errors.append(f"{path.name} — {error}")
    if not index:
        errors.append("No promises found")
    for key, witnesses in index.items():
        if not witnesses:
            errors.append(f"Unmapped promise {key}")
        elif listing:
            print(key, *witnesses, sep="\t")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"{len(index)}/{len(index)} promises mapped (100%) across {len(walks)} scheduled walks.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--list", action="store_true")
    audit(Path(__file__).resolve().parents[1], parser.parse_args().list)
