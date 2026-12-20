"""Select validation from a complete Git diff, including deletions and both sides of moves."""
import os
from pathlib import Path
import re
import subprocess

POLICY = {"AGENTS.md", "tools/atlas.py", "tools/change_scope.py", ".github/dependabot.yml"}
APP = {"templates/atlas.html", "index.html", "assets/atlas.js", "assets/brief.js",
       "assets/community.js"}


def classify(paths):
    result = set()
    for path in paths:
        if path in POLICY or path.startswith((".github/workflows/", "tests/")):
            result.add("policy")
        elif path in APP:
            result.add("application")
        elif path.startswith(("data/", "queries/")):
            result.add("research")
        elif path.endswith(".md") and ("/" not in path or path.startswith("docs/")):
            result.add("documentation")
        else:
            result.add("research")
    return result or {"research"}


def changes(base):
    if not base or base == "0" * 40:
        return []
    if not re.fullmatch("[a-f0-9]{40}", base):
        raise ValueError("Invalid base commit")
    names = subprocess.check_output(
        ["git", "diff", "--name-only", "--no-renames", "-z", base, "HEAD", "--"])
    return [os.fsdecode(name) for name in names.split(b'\0') if name]


def check_docs(paths):
    for name in set(paths) | {"README.md", "AGENTS.md"}:
        p = Path(name)
        if p.suffix != ".md" or not p.exists():
            continue
        if p.is_symlink() or not p.is_file():
            raise ValueError(f"Invalid document {name}")
        body = p.read_text(encoding="utf-8")
        if not body.strip() or re.search(r"^(<<<<<<< |=======\s*$|>>>>>>> )", body, re.M):
            raise ValueError(f"Empty or conflicted document {name}")
        for target in re.findall(r'\]\(([^\s)]+)\)', body):
            target = target.split("#")[0]
            if target and ":" not in target and not (p.parent / target).exists():
                raise ValueError(f"Missing local target in {name}: {target}")


if __name__ == "__main__":
    paths = changes(os.environ.get("BASE_SHA"))
    scope = classify(paths)
    print("Validation scope:", ", ".join(sorted(scope)))
    check_docs(paths)
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        print("research=" + ("true" if "research" in scope else "false"), file=output)
