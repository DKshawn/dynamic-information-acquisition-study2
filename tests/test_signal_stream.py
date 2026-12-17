"""After npm run build, test the actual server in a disposable local data directory."""
from collections import Counter
import csv
from concurrent.futures import ThreadPoolExecutor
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

    def start(self, name, language="en"):
        self.entry = dict(externalId=name, language=language, nonce=str(uuid4()),
                          width=1280, height=600, languages=["en", language])
        session = self.post("session/start", **self.entry)
        self.pid = session["participantId"]
        self.orders = session["quizOrder"]
        self.assertEqual((session["practiceCount"], session["mainCount"]), (3, 36))
        self.assertEqual(set(self.orders), {"bag_mix","replacement","q2","prize_drop","q4","slider_meaning"})
        for order in self.orders.values():
            self.assertEqual(sorted(order), [0, 1, 2])
        self.assertNotIn("trials", session)
        self.assertEqual(session["trial"]["signals"], [])
        self.assertNotIn("trueState", session["trial"])
        self.assertEqual(self.post("session/start", **self.entry)["participantId"], self.pid)
        return session

    def pass_quiz(self):
        for seq, (q, a) in enumerate([("bag_mix", 2), ("bag_mix", 1), ("replacement", 0), ("q2", 2),
                                    ("prize_drop", 0), ("q4", 1), ("slider_meaning", 1)], 1):
            body = dict(participantId=self.pid, sequence=seq, question=q, answer=self.orders[q].index(a))
            res = self.post("session/quiz", **body)
            if seq == 1:
                restored = self.post("session/start", **self.entry)
                self.assertEqual(restored["quizOrder"], self.orders)
                self.assertEqual(restored["responses"][0]["answer"], a)
                self.assertEqual(restored["responses"][0]["displayPosition"], body["answer"])
            self.assertEqual(res["correct"], seq != 1)
            self.assertEqual(res["passed"], seq == 7)
            self.assertEqual(self.post("session/quiz", **body), res)

    def key(self, t):
        return dict(participantId=self.pid, isPractice=t["isPractice"], trialIndex=t["trialIndex"])

    def empty(self, t):
        return dict(self.key(t), attemptId=str(uuid4()), signalsObserved=[],
                    finalReport=t["priorB"], committedRevisions=[], sliderEvents=[],
                    stoppingTimeMs=100, chosenCard="A")

    def reject(self, expected, path, **payload):
        with self.assertRaises(HTTPError) as err:
            self.post(path, **payload)
        self.assertEqual(err.exception.code, expected)
        err.exception.close()

    def test_balanced_enrollment_and_prior_pairs(self):
        def register(body):
            return self.post("session/start", **body)

        entries = [dict(externalId=f"p{i}", nonce=str(uuid4()), studyId="balanced",
                        armOverride="incentivized", stakeOverride="higher") for i in range(12)]
        with ThreadPoolExecutor(max_workers=8) as pool:
            sessions = list(pool.map(register, entries + entries[:4]))
        self.assertEqual(sessions[:4], sessions[12:])
        groups = Counter((s["stakeArm"], s["beliefIncentiveArm"]) for s in sessions[:12])
        self.assertEqual(groups, {(m, a): 3 for m in ("higher", "lower")
                                  for a in ("incentivized", "no_incentive")})
        # Start another cohort after creating a deficit in the first one.
        register(dict(externalId="extra", studyId="balanced"))
        other = [register(dict(externalId=f"p{i}", studyId="other")) for i in range(4)]
        self.assertEqual(len({(s["stakeArm"], s["beliefIncentiveArm"]) for s in other}), 4)
        people = self.export("participants")
        self.assertEqual(len(people), 17)
        for p in people:
            schedule = json.loads(p["trial_schedule"])
            self.assertEqual(len(schedule), 39)
            for trial in schedule:
                self.assertEqual(trial["stakeArm"], p["stake_arm"])
                self.assertEqual(trial["stakeAmount"], (3 if p["stake_arm"] == "lower" else 6)
                                 * (2 if trial["stakeLevel"] == "high" else 1))
            main = [t for t in schedule if not t["isPractice"]]
            self.assertEqual(len(main), 36)
            self.assertEqual(p["planned_main_rounds"], "36")
            self.assertEqual([r["priorStrength"] for r in schedule[:3]], [.5, .7, .8])
            self.assertEqual([r["trialIndex"] for r in main], list(range(1,37)))
            self.assertEqual(Counter(r["priorStrength"] for r in main), {.5:12, .7:12, .8:12})
            self.assertEqual(len({(r["conditionId"], r["repSet"]) for r in main}), 36)
            for r in main:
                self.assertEqual(r["priorStrength"], [.5,.8,.7][(int(r["conditionId"][1:])-1)//6])
                self.assertEqual(r["favoredCard"], "none" if r["priorB"] == .5 else "A" if r["priorB"] < .5 else "B")
                self.assertAlmostEqual(r["priorStrength"], max(r["priorB"], 1-r["priorB"]))
                self.assertEqual(r["signalDiagnosticity"], .7)
            self.assertEqual(Counter((t["supplyMode"], t["stakeLevel"], t["priorB"])
                                     for t in main),
                             {(mode, level, prob): n for mode in ("fast", "slow", "self_paced")
                              for level in ("low", "high")
                              for prob, n in ((0.2, 1), (0.3, 1), (0.5, 2), (0.7, 1), (0.8, 1))})

    def test_quiz_order_and_input_validation(self):
        s = self.start("validate", "zh")
        t = s["trial"]
        trial = self.empty(t)
        self.reject(409, "session/start", externalId="VALIDATE")
        self.reject(409, "trial/save", **trial)
        self.reject(409, "session/quiz", participantId=self.pid, sequence=1, question="prize_drop", answer=0)
        self.pass_quiz()
        self.reject(409, "trial/save", **dict(trial, isPractice=False))
        self.reject(409, "trial/signals", **dict(self.key(t), isPractice=False), offset=0)
        self.reject(400, "trial/save", **dict(trial, finalReport=.72))
        edits = [dict(value=.72,tMs=60,signalStep=0),dict(value=.66,tMs=40,signalStep=0)]
        for bad in [edits,[dict(edits[0], tMs=110)], [dict(edits[0], signalStep=1)]]:
            self.reject(400,"trial/save",**dict(trial, finalReport=bad[-1]["value"], committedRevisions=bad,
                        sliderEvents=[dict(e, eventType="commit") for e in bad]))
        s1 = self.post("trial/signals", **self.key(t), offset=0)["signals"][0]
        self.reject(400,"trial/save",**dict(trial, signalsObserved=[dict(step=1,arrivedAtMs=1,signal=s1)]))
        events = [dict(sequence=1,eventType="trial_start",elapsedTimeMs=0,activeTimeMs=0,signalStep=0),
                  dict(sequence=2,eventType="signal_shown",elapsedTimeMs=1000,activeTimeMs=1000,
                       signal=s1,signalStep=1,viewportWidth=1280,viewportHeight=600),
                  dict(sequence=3,eventType="report_click",elapsedTimeMs=1300,activeTimeMs=1200,
                       signalStep=1,reportB=.64)]
        self.post("trial/events", **self.key(t), attemptId=str(uuid4()), events=events)
        self.assertEqual(self.export("trials"), [])
        exported = {r["event_type"]: r for r in self.export("trial_events")}
        self.assertEqual(exported["report_click"]["report_b"], "0.64")
        self.assertEqual(exported["signal_shown"]["signal"], s1)
        self.assertEqual(exported["signal_shown"]["viewport_width"], "1280")
        person = self.export("participants")[0]
        self.assertTrue(person["quiz_passed_at"])
        self.assertEqual(person["quiz_order_randomized"], "true")
        for q, correct in zip(["bag_mix","replacement","q2","prize_drop","q4","slider_meaning"],[1,0,2,0,1,1]):
            order = self.orders[q]
            ids = [2, 1] if q == "bag_mix" else [correct]
            positions = [order.index(i) + 1 for i in ids]
            self.assertEqual(json.loads(person[q + "_option_order"]), [i + 1 for i in order])
            self.assertEqual(int(person[q + "_correct_position"]), order.index(correct) + 1)
            self.assertEqual(int(person[q + "_correct_option_id"]), correct + 1)
            self.assertEqual(int(person[q + "_first_answer"]), positions[0])
            self.assertEqual(json.loads(person[q + "_selected_positions"]), positions)
            self.assertEqual(json.loads(person[q + "_selected_option_ids"]), [i + 1 for i in ids])
            self.assertEqual(person[q + "_first_correct"], "false" if q == "bag_mix" else "true")
        self.assertEqual(person["bag_mix_first_option_id"], "3")
        self.assertEqual(person["bag_mix_responses"], "2")
        self.assertEqual(person["replacement_first_option_id"], "1")
        self.assertEqual(person["replacement_responses"], "1")
        self.assertEqual(person["q1_first_answer"], "")
        self.assertEqual(person["tilt_first_answer"], "")
        self.assertEqual(person["prize_drop_first_option_id"], "1")
        self.assertEqual(person["q3_first_answer"], "")
        self.assertEqual(person["slider_meaning_first_option_id"], "2")
        self.assertEqual(person["slider_meaning_responses"], "1")
        self.assertEqual(person["q5_inc_first_answer"], "")
        self.assertEqual(person["q5_noinc_first_answer"], "")
        self.assertEqual(len(json.loads(person["quiz_responses"])), 7)
        self.assertEqual(person["quiz_errors"],"1")
        for _ in range(4):
            payload = self.empty(t)
            t = self.post("trial/save", **payload)["nextTrial"]
        self.reject(400, "session/complete", participantId=self.pid)

    def test_prolific_retry_limit_and_recovery(self):
        entry = dict(platform="prolific", externalId="Pilot", studyId="A", sessionId="B", nonce=str(uuid4()))
        session = self.post("session/start", **entry)
        body = dict(participantId=session["participantId"], question="bag_mix")
        for seq, option in enumerate([0, 2], 1):
            answer = dict(**body, answer=session["quizOrder"]["bag_mix"].index(option), sequence=seq)
            reply = self.post("session/quiz", **answer)
            self.assertEqual(reply["stopped"], seq == 2)
            self.assertEqual(reply, self.post("session/quiz", **answer))
            self.assertEqual(self.post("session/start", **entry)["quizStopped"], seq == 2)
        self.reject(409, "session/quiz", **body, answer=session["quizOrder"]["bag_mix"].index(1), sequence=3)
        row, = self.export("participants")
        self.assertEqual(row["quiz_status"], "return_requested")
        self.assertEqual(row["return_question"], "bag_mix")
        self.assertTrue(row["return_requested_at"])

    def test_geometric_settlement_and_exports(self):
        # Balance guarantees two incentivized sessions, one with zero signals.
        paid = 0
        for i in range(4):
            session = self.start("geometry" + str(i))
            self.assertFalse(session["legacyBsr"])
            self.assertNotIn("bsrTarget", session)
            self.pass_quiz()
            t = session["trial"]
            while t:
                payload = self.empty(t)
                if paid == 1 and not t["isPractice"]:
                    batch = self.post("trial/signals", **self.key(t), offset=0)["signals"]
                    obs = [dict(step=j, arrivedAtMs=4000*j, signal=v)
                           for j, v in enumerate(batch[:3], 1)]
                    # Two clicks before signal 2 and one just after it at the same millisecond.
                    revisions = [dict(tMs=8000, signalStep=j, value=b)
                                 for j,b in [(1,.31),(1,.42),(2,.73)]]
                    payload.update(signalsObserved=obs, stoppingTimeMs=12500,
                                   committedRevisions=revisions, finalReport=.73,
                                   sliderEvents=[dict(r,eventType="commit") for r in revisions])
                t = self.post("trial/save", **payload)["nextTrial"]
            p = self.post("session/complete", participantId=self.pid)["payoutSummary"]
            rows = [r for r in self.export("trials") if r["participant_id"] == self.pid]
            person = next(r for r in self.export("participants") if r["id"] == self.pid)
            if session["beliefIncentiveArm"] != "incentivized":
                self.assertEqual(person["bsr_method"], "")
                self.assertTrue(all(not r["bsr_target_step"] for r in rows))
                continue
            k = p["bsrTargetStep"]
            self.assertGreaterEqual(k, 1)
            n = 3 if paid else 0
            paid += 1
            selected, = [r for r in rows if r["bsr_method"]]
            b = (.42 if k == 1 else .73) if n else float(selected["prior_b"])
            score = round(1 - (b - int(selected["true_state"] == "B"))**2, 4)
            for row in (selected, person):
                self.assertEqual(row["bsr_method"], "geometric_signal")
                self.assertEqual(float(row["bsr_step_probability"]), .3)
                self.assertEqual(int(row["bsr_target_step"]), k)
                self.assertEqual(int(row["bsr_eval_step"]), min(n,k))
                self.assertEqual(int(row["bsr_observed_count"]), n)
                self.assertEqual(row["bsr_used_fallback"], str(k > n).lower())
                self.assertEqual(row["bsr_report_step"], str(min(k,2)) if n else "")
                self.assertEqual(row["bsr_report_time_ms"], "8000" if n else "")
                self.assertEqual(row["belief_eval_time_ms"], "")
                self.assertEqual(float(row["belief_report_at_eval"]), b)
                self.assertEqual(float(row["bsr_score"]), score)
                self.assertEqual(float(row["belief_bonus"]), 2 * (float(row["bsr_random_draw"]) < score))
        self.assertEqual(paid, 2)

    def test_prolific_bonus(self):
        for study in ["pilot", "other"]:
            entry = dict(platform="prolific", externalId="example", studyId=study,
                         sessionId=study+"-submission", nonce=str(uuid4()))
            session = self.post("session/start", **entry)
            self.entry, self.pid, self.orders = entry, session["participantId"], session["quizOrder"]
            self.pass_quiz()
            t = session["trial"]
            winners = {(r["is_practice"] == "true", int(r["trial_index"])): r["true_state"]
                       for r in self.export("trial_schedule") if r["participant_id"] == self.pid}
            while t:
                data = self.empty(t)
                data["chosenCard"] = winners[t["isPractice"], t["trialIndex"]]
                t = self.post("trial/save", **data)["nextTrial"]
            payout = self.post("session/complete", participantId=self.pid)["payoutSummary"]
            self.assertEqual(payout["basePay"], 3)
            if study == "pilot":
                expected = payout["choiceBonus"] + payout["beliefBonus"]
        self.assertEqual(self.export("prolific_bonus&study_id=pilot"),
                         [dict(submission_id="pilot-submission", bonus_amount=f"{expected:.2f}")])

    def test_sampling_continues_after_rounding_to_zero(self):
        session = self.start("long-sample")
        self.pass_quiz()
        key = dict(participantId=session["participantId"], isPractice=True, trialIndex=3)
        trial = session["trial"]
        for _ in range(2):
            trial = self.post("trial/save", **self.empty(trial))["nextTrial"]
        signals = list(trial["signals"])
        while len(signals) < 360:
            signals.extend(self.post("trial/signals", **key, offset=len(signals))["signals"])
        winner = next(r["true_state"] for r in self.export("trial_schedule")
                      if r["is_practice"] == "true" and r["trial_index"] == "3")
        observed = [dict(step=i, arrivedAtMs=i*50, signal=s) for i, s in enumerate(signals[:360], 1)]
        result = self.post("trial/save", **key, attemptId=str(uuid4()), chosenCard=winner, signalsObserved=observed,
                           stoppingTimeMs=18500, sliderEvents=[], committedRevisions=[], finalReport=trial["priorB"])
        self.assertTrue(result["isCorrect"])
        self.assertEqual(result["choiceNetPayoff"], 0)
        self.assertEqual(len(self.export("signals")), 360)

    def test_unbounded_round_and_settlement(self):
        session = self.start("synthetic", "ja")
        self.pass_quiz()
        person = session["participantId"]
        menu = {"lower": [3, 6], "higher": [6, 12]}[session["stakeArm"]]
        self.assertNotIn("prngSeed", session)
        sample = session["trial"]
        seen = []
        while sample["isPractice"] or sample["supplyMode"] != "self_paced":
            seen.append(sample)
            sample = self.post("trial/save", **self.empty(sample))["nextTrial"]
        seen.append(sample)
        key = dict(participantId=person, isPractice=False, trialIndex=sample["trialIndex"])
        seed = self.export("participants")[0]["prng_seed"].encode()
        planned = self.export("trial_schedule")
        self.assertEqual(len(planned), 39)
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
        self.assertTrue(self.post("trial/save", **payload)["replayed"])
        self.reject(409, "trial/save", **dict(payload, chosenCard="B" if winner=="A" else "A"))
        trial = result["nextTrial"]
        while trial:
            seen.append(trial)
            trial = self.post("trial/save", **self.empty(trial))["nextTrial"]
        self.assertEqual(len(seen), 39)
        main = [t for t in seen if not t["isPractice"]]
        self.assertEqual(sorted(t["stakeAmount"] for t in main), [menu[0]]*18 + [menu[1]]*18)
        for t in seen:
            self.assertNotIn("trueState", t)
            self.assertEqual(t["signals"], [])
            self.assertEqual(t["stakeArm"], session["stakeArm"])
            self.assertEqual(t["stakeAmount"], menu[int(t["stakeLevel"] == "high")])
            self.assertEqual(t["discountFactor"], .978)
            self.assertIsNone(t["costPerSignal"])
        with ThreadPoolExecutor(5) as pool:
            draws = list(pool.map(lambda _: self.post("session/complete", participantId=person)["payoutSummary"], range(5)))
        payout = self.post("session/complete", participantId=person)["payoutSummary"]
        self.assertEqual(draws, [payout]*5)
        self.assertEqual(self.post("session/start", **self.entry)["payoutSummary"], payout)
        self.assertEqual(payout["choiceTrialDiscountFactor"], .978)
        self.assertIsNone(payout["choiceTrialSignalCostTotal"])
        self.assertEqual(payout["choiceBonus"], payout["choiceTrialPrizeAtStop"] if payout["choiceTrialCorrect"] else 0)
        self.assertEqual(round(3 + payout["choiceBonus"] + payout["beliefBonus"], 2), payout["totalPay"])
        if session["beliefIncentiveArm"] == "incentivized":
            self.assertNotEqual(payout["choiceTrialIndex"], payout["beliefTrialIndex"])
            self.assertEqual(payout["beliefBonus"], 2 if payout["bsrRandomDraw"] < payout["bsrScore"] else 0)
        else:
            self.assertEqual(payout["beliefBonus"], 1)
        trials = self.export("trials")
        self.assertEqual(len(trials), 39)
        self.assertTrue(all(r["planned_main_rounds"] == "36" for r in trials + planned))
        self.assertEqual(sum(r["prior_strength"] == "0.7" for r in trials if r["is_practice"] == "false"), 12)
        self.assertEqual(sum(t["occurrence"] == "2" for t in trials),18)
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
