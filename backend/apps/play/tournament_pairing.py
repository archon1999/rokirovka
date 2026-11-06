from decimal import Decimal

import networkx as nx


def pair_round(entries, ranking, games, round_number):
    """Maximize non-repeating pairs, then minimize score and color imbalance."""
    by_id = {entry.user_id: entry for entry in entries}
    ids = [row["user_id"] for row in ranking if row["user_id"] in by_id]
    rank = {user_id: index for index, user_id in enumerate(ids)}
    points = {row["user_id"]: int(Decimal(str(row["points"])) * 2) for row in ranking}
    played, colors = set(), {user_id: [] for user_id in ids}
    for game in sorted(games, key=lambda game: (game.round, str(game.pk))):
        played.add(frozenset((game.white_id, game.black_id)))
        for user_id, color in ((game.white_id, 1), (game.black_id, -1)):
            if user_id in colors:
                colors[user_id].append(color)

    def color_cost(user_id, color):
        history = colors[user_id]
        balance = abs(sum(history) + color)
        three = len(history) >= 2 and history[-2:] == [color, color]
        return (
            max(0, balance - 2) * 1000 + three * 500 + balance * 10 + bool(history and history[-1] == color)
        )

    def orient(left, right):
        if rank[left] > rank[right]:
            left, right = right, left
        forward = color_cost(left, 1) + color_cost(right, -1)
        reverse = color_cost(right, 1) + color_cost(left, -1)
        if reverse < forward or (reverse == forward and (round_number + rank[left]) % 2 == 0):
            return right, left, reverse
        return left, right, forward

    graph = nx.Graph()
    graph.add_nodes_from(ids)
    for index, left in enumerate(ids):
        for right in ids[index + 1 :]:
            if frozenset((left, right)) in played:
                continue
            _, _, color_penalty = orient(left, right)
            distance = (
                abs(rank[right] - rank[left] - len(ids) // 2)
                if round_number == 1
                else abs(rank[right] - rank[left])
            )
            cost = abs(points[left] - points[right]) * 10**8 + color_penalty * 1000 + distance * 10
            graph.add_edge(left, right, weight=cost)
    bye_node = "bye"
    if len(ids) % 2:
        graph.add_node(bye_node)
        least_byes = min(entry.byes for entry in entries)
        for user_id in ids:
            if by_id[user_id].byes == least_byes:
                graph.add_edge(
                    user_id,
                    bye_node,
                    weight=points[user_id] * 10**11 + (len(ids) - rank[user_id]) * 10**8,
                )
    matching = nx.min_weight_matching(graph)
    pairs = []
    paired = set()
    for left, right in matching:
        if bye_node not in (left, right):
            white, black, _ = orient(left, right)
            pairs.append((white, black))
            paired.update((white, black))
    if not pairs:
        return None
    pairs.sort(key=lambda pair: min(rank[pair[0]], rank[pair[1]]))
    return pairs, [user_id for user_id in ids if user_id not in paired]
