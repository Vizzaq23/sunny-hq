"""Compare two proposed retry mechanisms across every ordering of two callers.

Both callers use the same resource ID. Each reads status before attempting one
write. The owner-side alternative reserves the ID as one indivisible operation.
This is a reference model for reviewing a proposal, not a service integration.
"""

from itertools import permutations
import json


def compare(order):
    available_at_read = {}
    client_effects = 0
    owner_effects = 0
    for caller, step in order:
        if step == "read":
            available_at_read[caller] = client_effects == 0
        else:
            if available_at_read[caller]:
                client_effects += 1
            if owner_effects == 0:
                owner_effects += 1
    return client_effects, owner_effects


def main():
    events = [(caller, step) for caller in ("A", "B") for step in ("read", "write")]
    orders = [order for order in permutations(events) if all(
        order.index((caller, "read")) < order.index((caller, "write"))
        for caller in ("A", "B")
    )]
    results = [compare(order) for order in orders]
    unsafe = [order for order, (count, _) in zip(orders, results) if count > 1]
    print(json.dumps({
        "schedules": len(orders),
        "client_check_duplicates": len(unsafe),
        "owner_reservation_duplicates": sum(count > 1 for _, count in results),
        "counterexample": unsafe[0] if unsafe else None,
    }, indent=2))
    # Of six legal schedules, only the two serial orders finish the first
    # write before the second read. Every owner reservation must produce once.
    return len(orders) == 6 and len(unsafe) == 4 and all(n == 1 for _, n in results)


if __name__ == "__main__":
    raise SystemExit(0 if main() else 1)
