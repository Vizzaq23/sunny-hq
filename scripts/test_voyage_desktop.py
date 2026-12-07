"""Run isolated Sunny Electron flow checks. Requires npm ci, Electron and npm run build."""
import json
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / ".sunny-dev" / "voyage-python"
ELECTRON = ROOT / "node_modules/electron/dist/electron.exe"


class DesktopTests(unittest.TestCase):
    def check_flow(self, name):
        self.assertTrue(ELECTRON.is_file(), "Install the locked Electron runtime first.")
        self.assertTrue((ROOT / "dist/index.html").is_file(), "Build Sunny first.")
        OUTPUT.mkdir(parents=True, exist_ok=True)
        folder = Path(tempfile.mkdtemp(prefix=name + "-", dir=OUTPUT))
        print(f"Fixture evidence: {folder}", flush=True)
        env = {k: v for k, v in os.environ.items()
               if k.upper() not in {"ELECTRON_RUN_AS_NODE", "SUNNY_WATCH_PREVIEW"}}
        env.update(SUNNY_SMOKE_HIDDEN="1", SUNNY_WORKFLOW_CHECK_OUTPUT=str(folder))
        with (folder / "electron.log").open("wb") as log:
            result = subprocess.run([str(ELECTRON), "desktop/workflow-smoke.cjs",
                                     f"--{name}-only"], cwd=ROOT, env=env,
                                    stdout=log, stderr=subprocess.STDOUT, timeout=180)
        self.assertEqual(result.returncode, 0, (folder / "electron.log").read_text(
            encoding="utf-8", errors="replace")[-1800:])
        receipt = json.loads((folder / f"{name}-result.json").read_text())
        self.assertIs(receipt["passed"], True)
        self.assertIs(receipt["syntheticTransport"], True)
        self.assertIs(receipt["liveProviderProof"], False)
        return folder, receipt

    def check_zoomed_flow(self, name):
        folder, _ = self.check_flow(name)
        for width, height, zoom in [(1440, 900, 1), (390, 844, 1), (1440, 900, 2)]:
            png = folder / f"{name}-{width}-zoom-{zoom}.png"
            with png.open("rb") as image:
                header = image.read(24)
            self.assertEqual(header[:8], b"\x89PNG\r\n\x1a\n")
            self.assertEqual(struct.unpack(">II", header[16:24]), (width, height))

    def test_history(self):
        self.check_zoomed_flow("history")

    def test_continuity(self):
        self.check_zoomed_flow("continuity")

    def test_sunny_deck(self):
        folder, receipt = self.check_flow("sunny-deck")
        self.assertEqual([(size["width"], size["height"]) for size in receipt["sizes"]],
                         [(1440, 900), (390, 844)])
        for size in receipt["sizes"]:
            width, height = size["width"], size["height"]
            self.assertGreater(size["board"], 700 if width == 1440 else width * .68)
            for scene in ["home", "deck"]:
                path = folder / f"sunny-{scene}-{width}.png"
                with path.open("rb") as image:
                    header = image.read(24)
                self.assertEqual(header[:8], b"\x89PNG\r\n\x1a\n")
                self.assertEqual(struct.unpack(">II", header[16:24]), (width, height))


if __name__ == "__main__":
    unittest.main(verbosity=2)
