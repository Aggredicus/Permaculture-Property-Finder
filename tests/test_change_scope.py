import unittest
from unittest.mock import patch
from tools.change_scope import classify, changes, check_docs


class ValidationPolicy(unittest.TestCase):
    def test_docs(self):
        self.assertEqual(classify(["README.md", "docs/a/b.md"]), {"documentation"})
        check_docs(["PARCEL_ANALYSIS_ROADMAP.md"])

    def test_software_and_policy(self):
        self.assertEqual(classify(["index.html", "templates/atlas.html", "assets/community.js",
                                   ".github/workflows/pages.yml", "AGENTS.md", "tests/test_atlas.py",
                                   "tools/atlas.py"]), {"application", "policy"})

    def test_research_always_wins(self):
        for path in ["data/database.json", "data/research/a.md", "data/runs/x",
                     "queries/ecovillage.json", "unrecognized/file.md", "new.py"]:
            self.assertEqual(classify(["README.md", "assets/atlas.js", path]),
                             {"documentation", "application", "research"})
        self.assertEqual(classify(changes("")), {"research"})

    @patch("subprocess.check_output", return_value=b"data/old.md\\nname\0docs/new.md\0")
    def test_moves(self, run):
        self.assertIn("research", classify(changes("a"*40)))
        self.assertIn("--no-renames", run.call_args.args[0])

    def test_invalid_base(self):
        with self.assertRaises(ValueError):
            changes("--bad")
