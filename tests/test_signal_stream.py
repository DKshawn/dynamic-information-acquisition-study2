"""After npm run build, test the actual server in a disposable local data directory."""
import csv
import hashlib
import hmac
import io
import json
import os
import socket
import subprocess
import tempfile
import time
import unittest
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]


class SignalStream(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        folder = Path(scratch.name)
        for name in [".next", "node_modules", "package.json"]:
            (folder / name).symlink_to(ROOT / name)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        self.base = f"http://127.0.0.1:{port}/api/"
        token = uuid4().hex
        env = dict(os.environ, NEXT_PUBLIC_SUPABASE_URL="", SUPABASE_SERVICE_ROLE_KEY="",
                   ADMIN_TOKEN=token, VERCEL="", NEXT_TELEMETRY_DISABLED="1")
        server = subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start",
                                   "-H", "127.0.0.1", "-p", str(port)], cwd=folder, env=env)
        self.addCleanup(server.wait, timeout=10)
        self.addCleanup(server.terminate)
        for _ in range(100):
            try:
                with urlopen(f"http://127.0.0.1:{port}/admin", timeout=2):
                    break
            except URLError:
                if server.poll() is not None:
                    raise
                time.sleep(0.1)
        else:
            self.fail("Local test server did not start")
        with self.request("admin/login", {"token": token}) as res:
            self.cookie = res.headers["Set-Cookie"].split(";", 1)[0]

    def request(self, endpoint, payload):
        return urlopen(Request(self.base + endpoint, json.dumps(payload).encode(),
                               {"Content-Type": "application/json"}), timeout=10)

    def post(self, endpoint, **payload):
        with self.request(endpoint, payload) as res:
            return json.load(res)

    def export(self, name):
        req = Request(self.base + "export?format=csv&table=" + name, headers={"Cookie": self.cookie})
        with urlopen(req, timeout=10) as res:
            return list(csv.DictReader(io.StringIO(res.read().decode())))

    def test_sampling_continues_after_rounding_to_zero(self):
        session = self.post("session/start", externalId="long-sample")
        key = dict(participantId=session["participantId"], isPractice=True, trialIndex=3)
        trial = session["trials"][2]
        signals = list(trial["signals"])
        while len(signals) < 360:
            signals.extend(self.post("trial/signals", **key, offset=len(signals))["signals"])
        winner = next(r["true_state"] for r in self.export("trial_schedule")
                      if r["is_practice"] == "true" and r["trial_index"] == "3")
        observed = [dict(step=i, arrivedAtMs=i*50, signal=s) for i, s in enumerate(signals[:360], 1)]
        result = self.post("trial/save", **key, chosenCard=winner, signalsObserved=observed,
                           stoppingTimeMs=18500, sliderEvents=[], committedRevisions=[], finalReport=trial["priorB"])
        self.assertTrue(result["isCorrect"])
        self.assertEqual(result["choiceNetPayoff"], 0)
        self.assertEqual(len(self.export("signals")), 360)

    def test_unbounded_round_and_settlement(self):
        session = self.post("session/start", externalId="synthetic", language="ja")
        person = session["participantId"]
        menu = {"lower": [3, 6], "higher": [6, 12]}[session["stakeArm"]]
        self.assertNotIn("prngSeed", session)
        self.assertEqual(len(session["trials"]), 27)
        main = [t for t in session["trials"] if not t["isPractice"]]
        self.assertEqual(sorted(t["stakeAmount"] for t in main), [menu[0]]*12 + [menu[1]]*12)
        for t in session["trials"]:
            self.assertNotIn("trueState", t)
            self.assertEqual(t["stakeArm"], session["stakeArm"])
            self.assertEqual(t["stakeAmount"], menu[int(t["stakeLevel"] == "high")])
            self.assertEqual(t["discountFactor"], .978)
            self.assertIsNone(t["costPerSignal"])
        sample = next(t for t in main if t["supplyMode"] == "self_paced")
        key = dict(participantId=person, isPractice=False, trialIndex=sample["trialIndex"])
        seed = self.export("participants")[0]["prng_seed"].encode()
        planned = self.export("trial_schedule")
        self.assertEqual(len(planned), 27)
        winner = next(r["true_state"] for r in planned
                      if r["is_practice"] == "false" and int(r["trial_index"]) == sample["trialIndex"])
        signals = list(sample["signals"])
        while len(signals) < 97:
            req = dict(key, offset=len(signals))
            batch = self.post("trial/signals", **req)
            self.assertEqual(batch, self.post("trial/signals", **req))
            self.assertEqual(set(batch), {"offset", "signals"})
            self.assertTrue(batch["signals"])
            signals.extend(batch["signals"])
        for step, signal in enumerate(signals, 1):
            msg = f"signal-v1:main:{sample['trialIndex']}:{step}".encode()
            draw = int.from_bytes(hmac.new(seed, msg, hashlib.sha256).digest()[:4], "big") / 2**32
            self.assertEqual(signal == winner, draw < .7)
        attempt = str(uuid4())
        events = [dict(sequence=1, eventType="trial_start", elapsedTimeMs=0, activeTimeMs=0, signalStep=0),
                  dict(sequence=2, eventType="choice_click", elapsedTimeMs=5000, activeTimeMs=5000,
                       signalStep=97, card=winner)]
        self.post("trial/events", **key, attemptId=attempt, events=events)
        observed = [dict(step=i, arrivedAtMs=i*50, signal=s) for i, s in enumerate(signals[:97], 1)]
        change = dict(tMs=4880, value=.66, signalStep=97)
        payload = dict(key, attemptId=attempt, signalsObserved=observed, finalReport=.66,
                       committedRevisions=[change], sliderEvents=[dict(change, eventType="commit")],
                       stoppingTimeMs=5000, chosenCard=winner)
        observed[-1]["signal"] = "B" if signals[96] == "A" else "A"
        with self.assertRaises(HTTPError) as err:
            self.post("trial/save", **payload)
        self.assertEqual(err.exception.code, 400)
        err.exception.close()
        observed[-1]["signal"] = signals[96]
        result = self.post("trial/save", **payload)
        self.assertEqual(result["choiceNetPayoff"], round(sample["stakeAmount"] * .978**97, 2))
        for trial in main:
            if trial is sample:
                continue
            self.post("trial/save", participantId=person, trialIndex=trial["trialIndex"], isPractice=False,
                      signalsObserved=[], finalReport=trial["priorB"], committedRevisions=[], sliderEvents=[],
                      stoppingTimeMs=100, chosenCard="A")
        payout = self.post("session/complete", participantId=person)["payoutSummary"]
        self.assertEqual(payout["choiceTrialDiscountFactor"], .978)
        self.assertIsNone(payout["choiceTrialSignalCostTotal"])
        self.assertEqual(payout["choiceBonus"], payout["choiceTrialPrizeAtStop"] if payout["choiceTrialCorrect"] else 0)
        self.assertEqual(round(2 + payout["choiceBonus"] + payout["beliefBonus"], 2), payout["totalPay"])
        if session["beliefIncentiveArm"] == "incentivized":
            self.assertNotEqual(payout["choiceTrialIndex"], payout["beliefTrialIndex"])
            self.assertEqual(payout["beliefBonus"], 2 if payout["bsrRandomDraw"] < payout["bsrScore"] else 0)
        else:
            self.assertEqual(payout["beliefBonus"], 1)
        trials = self.export("trials")
        self.assertEqual(len(trials), 24)
        saved = next(t for t in trials if t["attempt_id"] == attempt)
        self.assertEqual(saved["payoff_rule"], "multiplicative")
        self.assertEqual(saved["cost_per_signal"], "")
        self.assertEqual(saved["relative_signal_cost"], "")
        self.assertEqual(saved["signals_observed_count"], "97")
        self.assertEqual(float(saved["prize_at_stop"]), result["choiceNetPayoff"])
        rows = self.export("signals")
        self.assertEqual([r["signal"] for r in rows], signals[:97])
        for step, row in enumerate(rows, 1):
            self.assertEqual(float(row["remaining_prize"]), round(sample["stakeAmount"] * .978**step, 2))
        for name in ("signals", "committed_revisions"):
            self.assertEqual(self.export(name)[-1]["remaining_prize"], saved["prize_at_stop"])
        self.assertEqual(self.export("slider_events")[-1]["signal_step"], "97")
        self.assertIn("97", {e["signal_step"] for e in self.export("trial_events")})
        self.assertEqual(self.export("participants")[0]["stake_arm"], session["stakeArm"])


if __name__ == "__main__":
    unittest.main()
