"""Read JSONL match records from stdin. Use --archive DIR for the factory comparison."""
import argparse
import json
import sys
from pathlib import Path


def summary(rows):
    pairs = {}
    for r in rows:
        seed, side = r["seed"], r["side"]
        win = r["win"] if "win" in r else int(side == r["winner"])
        seats = pairs.setdefault(seed, {})
        if (side not in (0, 1) or side in seats or win not in (0, 1)
                or r.get("error") or r.get("winner", 0) not in (0, 1)):
            raise ValueError(f"Invalid match or duplicate seat for {seed}")
        seats[side] = win
    if not pairs or any(len(s) != 2 for s in pairs.values()):
        raise ValueError("Expected two complete opposite seats for every seed")
    wins = [sum(s.values()) for s in pairs.values()]
    a, b, n = wins.count(2), wins.count(0), len(wins)
    rate = f"{a/(a+b):.1%}" if a+b else "N/A"
    return f"| {sum(wins)/2/n:.1%} | {a} | {n-a-b} | {b} | {a+b}/{n} ({(a+b)/n:.1%}) | {rate} |"


def archive(root):
    def read(path):
        return [json.loads(x) for x in (root/path).read_text().splitlines()]
    yield "4B vs 4A", [r for r in read("02-planning/results/matches.jsonl") if r["code"] == "H"]
    test, = [r for r in read("03-tuning/runs.jsonl") if r["phase"] == "test"]
    yield "4C vs 4B", test["rows"]
    for i, folder in enumerate(["04-memory", "05-ownership", "06-behavior"], 1):
        yield f"4D.{i} vs " + ("4B" if i == 1 else "4D.1"), read(folder+"/seat0.jsonl")+read(folder+"/seat1.jsonl")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--archive", type=Path)
    args = p.parse_args()
    runs = archive(args.archive) if args.archive else [("Challenger", map(json.loads, sys.stdin))]
    print("| Comparison | Overall | Swept | Split | Lost both | Decisive pairs | Decisive win rate |")
    print("|---|---:|---:|---:|---:|---:|---:|")
    for name, rows in runs:
        print("|", name, summary(rows))
