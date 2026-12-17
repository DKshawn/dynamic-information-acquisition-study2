"""Run after npm run build. Exercise the protected HTTP routes with a local REST fixture."""
import csv
import io
import json
import os
import re
import socket
import subprocess
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlsplit
from urllib.request import Request, urlopen
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
TOKEN = uuid4().hex
STAMP = "2026-01-01T00:00:00Z"
TABLES = {"participants": [], "trials": [], "trial_events": []}
FILES = [*TABLES, "trial_schedule", "signals", "slider_events", "committed_revisions"]


class RestFixture(BaseHTTPRequestHandler):
    """Emulate the PostgREST ordering, cursor, count and a server cap below the page size."""
    def do_GET(self):
        url = urlsplit(self.path)
        query = parse_qs(url.query)
        records = TABLES[url.path.rsplit("/", 1)[1]]
        total = len(records)
        if "id" in query:
            op, value = query["id"][0].split(".", 1)
            if url.path.endswith("trial_events"):
                value = int(value)
            records = [r for r in records if (r["id"] > value if op == "gt" else r["id"] < value)]
        desc = query["order"][0].endswith("id.desc")
        records = sorted(records, key=lambda r: r["id"], reverse=desc)
        limit = min(67, int(query["limit"][0]))
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Range", f"0-{min(total, limit)-1}/{total}" if total else "*/0")
        self.end_headers()
        self.wfile.write(json.dumps(records[:limit]).encode())

    def log_message(self, *args):
        pass


def seed():
    trial = dict(participant_id="p1", is_practice=False, trial_index=1, condition_id="C01",
                 rep_set=1, prior_strength=0.5, favored_card="none", prior_b=0.5,
                 signal_diagnosticity=0.7, supply_mode="self_paced", refresh_interval_ms=None,
                 stake_level="low", stake_amount=2, cost_per_signal=0.04, true_state="B",
                 signals_generated=["B", "A"] * 10, signals_observed_count=1,
                 signals_observed=[dict(signal="B", step=1, arrivedAtMs=50)],
                 slider_events=[dict(eventType="commit", tMs=50, signalStep=0, value=0),
                                dict(eventType="commit", tMs=50, signalStep=1, value=0.3)],
                 committed_revisions=[dict(tMs=50, signalStep=0, value=0),
                                      dict(tMs=50, signalStep=1, value=0.3)],
                 final_report=0.3, stopping_time_ms=99, chosen_card="B", is_correct=True,
                 mismatch_guard_count=0, mismatch_confirmed=False, choice_net_payoff=4.36,
                 bayesian_final_b=0.7, created_at=STAMP)
    payout = dict(basePay=2, choiceTrialIndex=2, choiceTrialChosenCard="A", choiceTrialTrueState="B",
                  choiceTrialCorrect=False, choiceTrialSignalsCount=0, choiceTrialStake=2,
                  choiceTrialSignalCostTotal=0, choiceBonus=2.4, beliefIncentiveArm="incentivized",
                  beliefTrialIndex=1, beliefEvalTimeMs=50, beliefReportAtEval=0.3,
                  beliefTrialTrueState="B", bsrScore=0.51, bsrRandomDraw=0.52, beliefBonus=0, totalPay=4.4)
    control = dict(payout, beliefIncentiveArm="no_incentive", beliefTrialIndex=None,
                   beliefEvalTimeMs=None, beliefReportAtEval=None, beliefTrialTrueState=None,
                   bsrScore=None, bsrRandomDraw=None, beliefBonus=1, totalPay=5.4)
    schedule = [dict(trialIndex=i, isPractice=False, signals=trial["signals_generated"], trueState="B")
                for i in (1, 2)]
    for i, s in enumerate([payout, control, None, dict(payout, beliefEvalTimeMs=0,
                          beliefReportAtEval=0, bsrScore=0, bsrRandomDraw=0)], 1):
        TABLES["participants"].append(dict(
            id=f"p{i}", external_id='参加者,"1"\n記録' if i == 1 else "=example",
            platform="lab", language="ja", study_id=None, session_id=None,
            belief_incentive_arm=s["beliefIncentiveArm"] if s else "incentivized",
            quiz_attempts=2, prng_seed="seed", trial_schedule=schedule,
            consent_accepted_at=STAMP, completed_at=STAMP if s else None, created_at=STAMP,
            choice_bonus_trial_index=2 if s else None, belief_bonus_trial_index=s and s["beliefTrialIndex"],
            base_pay=2, choice_bonus=s and s["choiceBonus"], belief_bonus=s and s["beliefBonus"],
            total_pay=s and s["totalPay"], payout_summary=s))
    TABLES["trials"].extend([
        dict(trial, id="t1", attempt_id="a1"),
        dict(trial, id="t2", attempt_id="a2", is_practice=True),
        dict(trial, id="t3", attempt_id="a3", trial_index=2, chosen_card="A", is_correct=False,
             choice_net_payoff=2.4, signals_observed_count=0, signals_observed=[], bayesian_final_b=0.5,
             slider_events=[], committed_revisions=[], final_report=0.5),
        dict(trial, id="t4", attempt_id="a4", participant_id="p2"),
    ])
    TABLES["trial_events"].append(dict(
        id=1, participant_id="p3", trial_index=1, is_practice=False, attempt_id="unsaved",
        sequence=2, event_type="page_hide", elapsed_time_ms=80, active_time_ms=80,
        signal_step=0, card=None, page_persisted=False, received_at=STAMP))


class Exports(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rest = ThreadingHTTPServer(("127.0.0.1", 0), RestFixture)
        threading.Thread(target=rest.serve_forever, daemon=True).start()
        cls.addClassCleanup(rest.server_close)
        cls.addClassCleanup(rest.shutdown)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        cls.url = f"http://127.0.0.1:{port}"
        env = dict(os.environ, ADMIN_TOKEN=TOKEN, SUPABASE_SERVICE_ROLE_KEY="test-only",
                   NEXT_PUBLIC_SUPABASE_URL=f"http://127.0.0.1:{rest.server_port}", NEXT_TELEMETRY_DISABLED="1")
        server = subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1",
                                   "-p", str(port)], cwd=ROOT, env=env)
        cls.addClassCleanup(server.wait, timeout=10)
        cls.addClassCleanup(server.terminate)
        for _ in range(100):
            try:
                urlopen(cls.url + "/admin", timeout=2).close()
                break
            except URLError:
                if server.poll() is not None:
                    raise
                time.sleep(0.1)
        req = Request(cls.url + "/api/admin/login", json.dumps({"token": TOKEN}).encode(),
                      {"Content-Type": "application/json"})
        with urlopen(req) as response:
            cls.cookie = response.headers["Set-Cookie"].split(";", 1)[0]

    def setUp(self):
        for rows in TABLES.values():
            rows.clear()
        seed()

    def get(self, query):
        req = Request(self.url + "/api/export?" + query, headers={"Cookie": self.cookie})
        return urlopen(req, timeout=30)

    def read(self, name):
        with self.get("format=csv&table=" + name) as res:
            self.assertEqual(res.headers["Cache-Control"], "no-store")
            self.assertIn(f'"{name}.csv"', res.headers["Content-Disposition"])
            reader = csv.DictReader(io.StringIO(res.read().decode(), newline=""))
            self.assertTrue(reader.fieldnames)
            self.assertEqual(len(set(reader.fieldnames)), len(reader.fieldnames))
            if name in TABLES:
                schema = (ROOT / "supabase/schema.sql").read_text()
                body = schema.split(f"create table if not exists public.{name} (")[1].split("\n);")[0]
                columns = set(re.findall(r"^  (\w+) \w+", body, re.M))
                columns.update(re.findall(rf"alter table public\.{name} add column if not exists (\w+)", schema))
                self.assertFalse(columns - set(reader.fieldnames))
            return list(reader)

    def test_settlement(self):
        p, control, pending, zero = self.read("participants")
        self.assertEqual(p["external_id"], TABLES["participants"][0]["external_id"])
        self.assertEqual(control["external_id"], "'=example")
        self.assertEqual(p["bsr_method"], "uniform_time")
        self.assertEqual(p["bsr_target_step"], "")
        self.assertEqual(p["choice_trial_correct"], "false")
        self.assertEqual(p["choice_trial_signal_cost_total"], "0")
        self.assertEqual(json.loads(p["payout_summary"]), TABLES["participants"][0]["payout_summary"])
        self.assertEqual([p[k] for k in ("belief_trial_index", "belief_eval_time_ms", "belief_report_at_eval",
                         "belief_trial_true_state", "bsr_score", "bsr_random_draw", "bsr_won", "belief_bonus")],
                         ["1", "50", "0.3", "B", "0.51", "0.52", "false", "0"])
        self.assertEqual(control["belief_bonus"], "1")
        self.assertEqual(pending["total_pay"], "")
        for row in (control, pending):
            self.assertEqual([row["bsr_won"], row["bsr_score"], row["belief_eval_time_ms"]], [""]*3)
        self.assertEqual([zero["belief_eval_time_ms"], zero["belief_report_at_eval"],
                          zero["bsr_score"], zero["bsr_random_draw"], zero["bsr_won"],
                          zero["belief_bonus"]], ["0"]*4 + ["false", "0"])

    def test_bsr_draw_boundary(self):
        participant = TABLES["participants"][0]
        for draw, won in [(0.5099, True), (0.5100, False), (0.5101, False)]:
            with self.subTest(draw=draw):
                bonus = 2 if won else 0
                participant.update(belief_bonus=bonus, total_pay=4.4 + bonus)
                participant["payout_summary"].update(bsrRandomDraw=draw, beliefBonus=bonus, totalPay=4.4 + bonus)
                for name in ("participants", "trials"):
                    row = self.read(name)[0]
                    self.assertEqual(row["bsr_score"], "0.51")
                    self.assertEqual(row["bsr_random_draw"], str(draw))
                    self.assertEqual(row["bsr_won"], str(won).lower())
                    self.assertEqual(row["belief_bonus"], str(bonus))

    def test_trial_links(self):
        paid, practice, choice, control = self.read("trials")
        self.assertEqual(paid["bsr_score"], "0.51")
        self.assertEqual(practice["is_belief_bonus_trial"], "false")
        self.assertEqual([row["bsr_score"] for row in (practice, choice, control)], [""]*3)
        self.assertEqual(choice["choice_bonus"], "2.4")
        self.assertEqual(choice["choice_report_mismatch"], "")
        self.assertEqual(paid["choice_report_mismatch"], "true")
        self.assertEqual(len(json.loads(paid["signals_generated"])), 20)
        self.assertEqual(len(self.read("trial_schedule")), 8)
        self.assertEqual(len(self.read("signals")), 3)
        self.assertEqual(len(self.read("slider_events")), 6)
        changes = self.read("committed_revisions")
        self.assertEqual([r["bayesian_b"] for r in changes[:2]], ["0.5", "0.7"])
        self.assertEqual(changes[0]["change"], "-0.5")
        event, = self.read("trial_events")
        self.assertEqual((event["attempt_id"], event["page_persisted"]), ("unsaved", "false"))

    def test_pagination(self):
        for table, rows in TABLES.items():
            if table == "trials":
                rows[0]["slider_events"] *= 45  # Exercise a multi-megabyte response.
            rows.extend(dict(rows[0], id=(100+i if table == "trial_events" else f"z{i:04}"))
                        for i in range(1010))
            data = self.read(table)
            self.assertEqual(len(data), len(rows))
            self.assertEqual({row["id"] for row in data}, {str(row["id"]) for row in rows})
        with self.get("view=inspector") as response:
            view = json.load(response)
            self.assertEqual(view["trialCount"], len(TABLES["trials"]))
            self.assertEqual(len(view["trials"]), 30)
        with self.get("table=trial_events&limit=30") as response:
            self.assertEqual(len(json.load(response)["events"]), 30)

    def test_json_and_limits(self):
        with self.get("format=json") as response:
            data = json.load(response)
            self.assertEqual(len(data["trials"]), 4)
            self.assertEqual(data["participants"][0]["payoutSummary"]["bsrScore"], 0.51)
        for query in ("format=csv&table=unknown", "format=csv&table=trial_events&limit=0"):
            with self.assertRaises(HTTPError) as error:
                self.get(query)
            error.exception.close()
            self.assertEqual(error.exception.code, 400)

    def test_access_and_headers(self):
        for rows in TABLES.values():
            rows.clear()
        for name in FILES:
            with self.assertRaises(HTTPError) as error:
                urlopen(self.url + "/api/export?format=csv&table=" + name)
            error.exception.close()
            self.assertEqual(error.exception.code, 401)
            self.assertEqual(self.read(name), [])


if __name__ == "__main__":
    unittest.main()
