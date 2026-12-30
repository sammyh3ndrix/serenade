"""The galaxy's regions: one for each big kind of music, and which one every genre falls in.

A genre goes where the genre map leads: from it up through its parents, and across to genres that share its artists.
"""
import numpy as np

# name, colour, the genres that define it
REGIONS = [
    ("Hip-hop", "#ff4630", "hip-hop trap rapping gangsta-rap southern-hip-hop boom-bap drill cloud-rap alternative-hip-hop"),
    ("R&B, soul and funk", "#ff4f96", "rnb r-and-b r-b rhythm-and-blues soul soul-music funk disco contemporary-r-b neo-soul gospel gospel-music contemporary-rnb"),
    ("Jazz and blues", "#4f7dff", "jazz blues bebop swing swing-music cool-jazz hard-bop electric-blues delta-blues big-band ragtime"),
    ("Reggae and Caribbean", "#62d94a", "reggae ska dub dancehall rocksteady roots-reggae soca calypso calypso-music zouk mento"),
    ("Rock", "#ff8a2b", "rock rock-music alternative-rock indie-rock hard-rock psychedelic-rock progressive-rock rock-and-roll grunge shoegaze blues-rock"),
    ("Metal", "#6f8cc4", "metal heavy-metal heavy-metal-music death-metal black-metal thrash-metal doom-metal nu-metal metalcore power-metal"),
    ("Punk", "#dcf23c", "punk punk-rock hardcore-punk post-punk emo pop-punk ska-punk crust-punk"),
    ("Electronic", "#22e0cc", "electronic electronic-music house house-music techno trance trance-music drum-and-bass ambient ambient-music dubstep synthwave idm breakbeat electronic-dance-music"),
    ("Pop", "#ec62ff", "pop pop-music dance-pop synth-pop teen-pop k-pop j-pop electropop indie-pop europop bubblegum-pop"),
    ("Country and folk", "#d9a441", "folk folk-music country country-music bluegrass bluegrass-music americana contemporary-folk-music folk-rock honky-tonk celtic-music singer-songwriter"),
    ("Classical and stage", "#e8cf9a", "classical classical-music opera symphony baroque-music romantic-music musical-theatre musical musical-play chamber-music ballet film-score choral-music"),
    ("Latin", "#ff7d6b", "salsa salsa-music reggaeton cumbia bossa-nova samba tango bachata merengue mariachi latin-pop bolero musica-popular-brasileira ranchera latin-music regional-mexican"),
    ("African", "#ffb01f", "afrobeat afrobeats highlife soukous amapiano mbalax juju-music kwaito rai mbaqanga african-popular-music ethio-jazz"),
    ("Asian and Middle Eastern", "#9a6bff", "hindustani-classical-music carnatic-music bollywood filmi arabic-music enka qawwali ghazal c-pop mandopop arabic-pop gamelan dangdut turkish-folk-music indian-classical-music bhangra"),
]


# A word in the name settles it, first match wins; then a few the map's links lead astray.
WORDS = [("hip-hop", 0), ("-rap", 0), ("rap-", 0), ("drill", 0), ("metal", 5), ("deathcore", 5), ("grindcore", 5), ("punk", 6), ("jazz", 2), ("blues", 2), ("reggae", 3), ("mambo", 11), ("samba", 11), ("rumba", 11)]
HAND = {
    1: "urban-contemporary christian-music",
    6: "crack-rock-steady",
    7: "space-disco",
    9: "russian-folk-song cruel-romance fado music-of-greece music-of-armenia nursery-rhyme",
    11: "mangue-bit moda-de-viola zamacueca cueca",
    12: "bikutsi isicathamiya mbube african-gospel congolese-rumba afrobeat ethio-jazz",
    13: "music-of-china jiuta indian-film-music luk-thung kroncong pop-melayu symphonic-mugham fantezi dangdut koplo",
}
SKIP = {"jazz-rap": 0, "reggae-rock": 3, "calypso-jazz": 3, "blues-rock": 4, "jazz-rock": 2, "industrial-metal": 5, "folk-punk": 6}
PLACES = {
    12: "Nigeria Ghana Senegal Mali Congo Angola Cameroon Kenya Tanzania Uganda Ethiopia Zimbabwe Mozambique Guinea Benin Togo Algeria Morocco Tunisia Africa Ivoire Madagascar Zambia Sudan Somalia",
    13: "India Pakistan Bangladesh Nepal Sri China Japan Korea Taiwan Hong Vietnam Thailand Indonesia Malaysia Philippines Cambodia Laos Mongolia Iran Iraq Turkey Syria Lebanon Israel Egypt Arabia Kuwait Afghanistan Azerbaijan Uzbekistan Kazakhstan",
    11: "Mexico Brazil Argentina Colombia Cuba Peru Chile Venezuela Ecuador Bolivia Uruguay Paraguay Panama Dominican Puerto Spain",
}


def sort_genres(slugs, W, edges, place, family):
    """edges: (child, parent, kind) as positions in slugs. Returns each genre's region and how sure that is."""
    n, at = len(slugs), {s: i for i, s in enumerate(slugs)}
    seeds = [[at[s] for s in seed.split() if s in at] for _, _, seed in REGIONS]
    G = np.array(W, float) * .5
    for c, p, kind in edges:
        weight = [1.6, .25, .6, .8][kind]
        G[c, p] += weight        # a genre listens to its parents far more than to its children
        G[p, c] += weight * .12
    G /= np.maximum(G.sum(1, keepdims=True), 1e-9)
    F = np.zeros((n, len(REGIONS)))
    start = np.zeros_like(F)
    for k, s in enumerate(seeds):
        start[s, k] = 1
    fixed = start.sum(1) > 0
    for _ in range(60):
        F = G @ F
        F[fixed] = start[fixed]
    region, sure = F.argmax(1), F.max(1) / np.maximum(F.sum(1), 1e-9)
    hand = {s: k for k, names in HAND.items() for s in names.split()} | SKIP
    for i, s in enumerate(slugs):
        if fixed[i]:
            continue
        word = next((k for w, k in WORDS if w in s), None)
        land = next((k for k, names in PLACES.items() if set(names.split()) & set(place[i].replace(",", " ").split())), None)
        if s in hand:
            region[i] = hand[s]
        elif word is not None:
            region[i] = word
        elif land is not None and sure[i] < .4:
            region[i] = land
        elif sure[i] == 0:
            region[i] = {"r": 0, "e": 7, "w": 9}.get(family[i], 8)
    return region, sure, seeds


def ball(n, seed):
    """n directions spread evenly over a sphere, turned at random."""
    k = np.arange(n) + .5
    up, a = 1 - 2 * k / n, k * 2.39996
    turn = np.linalg.qr(np.random.default_rng(seed).normal(size=(3, 3)))[0]
    return np.c_[np.cos(a) * np.sqrt(1 - up ** 2), up, np.sin(a) * np.sqrt(1 - up ** 2)] @ turn


def lay_out(region, size, W, seed=7, clumps=10):
    """Regions as separate clouds floating all around an empty middle, related ones side by side.

    Each region breaks into clumps: its biggest genres stand apart, and every smaller genre gathers round the big one it shares most artists with.
    Returns each region's (x, y, z, radius), each genre's (x, y, z), all with the galaxy's edge at 1, and the genre each one gathers round.
    """
    K, rng = len(REGIONS), np.random.default_rng(seed)
    many = np.array([size[region == k].sum() for k in range(K)])
    rad = .10 + .15 * np.sqrt(many / many.max())
    pull = np.array([[W[np.ix_(region == a, region == b)].sum() if a != b else 0 for b in range(K)] for a in range(K)])
    pull /= np.sqrt(np.outer(pull.sum(1), pull.sum(1)))
    off, best = 1 - np.eye(K), (1e9, None)
    for go in range(70):
        C = ball(K, go)[rng.permutation(K)] * rng.uniform(.5, .9, (K, 1))
        for step in range(400):
            D = C[:, None] - C[None]
            d = np.linalg.norm(D, axis=2) + np.eye(K)
            over = off * np.maximum(0, rad[:, None] + rad[None] + .15 - d)
            C = C + (D / d[..., None] * over[..., None]).sum(1) * .4 - (D * pull[..., None]).sum(1) * .04 * (1 - step / 400) - C * .01 * (1 - step / 400)
            C[:, 1] *= .997  # a little wider than tall, like the screens it is seen on
            m = np.linalg.norm(C, axis=1)
            C *= (np.maximum(m, .26 + rad) / m)[:, None]
        d = np.linalg.norm(C[:, None] - C[None], axis=2)
        # A good one keeps clouds apart, relatives close, and is not flat in any direction.
        cost = (pull * d).sum() + 60 * (off * np.maximum(0, rad[:, None] + rad[None] + .1 - d)).sum() + 2.5 * (np.linalg.norm(C, axis=1) + rad).max() - 5 * np.linalg.svd(C - C.mean(0), compute_uv=False)[-1] / K ** .5
        if cost < best[0]:
            best = (cost, C)
    C = best[1]
    edge = (np.linalg.norm(C, axis=1) + rad).max()
    C, rad = C / edge, rad / edge
    at, head = np.zeros((len(region), 3)), np.zeros(len(region), int)
    for k in range(K):
        i = np.where(region == k)[0]
        i = i[np.argsort(-size[i], kind="stable")]
        big, small = i[:clumps], i[clumps:]
        own = np.random.default_rng(100 + k)
        spot = np.vstack([[0, 0, 0], ball(len(big) - 1, 100 + k) * own.uniform(.56, .74, (len(big) - 1, 1))])
        # Neighbouring clumps should be related: swap any two places that bring relatives closer.
        near = W[np.ix_(big, big)]
        gap = np.linalg.norm(spot[:, None] - spot[None], axis=2)
        order = np.arange(len(big))
        for _ in range(4):
            for a in range(1, len(big)):
                for b in range(a + 1, len(big)):
                    new = order.copy()
                    new[[a, b]] = new[[b, a]]
                    if (near * gap[np.ix_(new, new)]).sum() < (near * gap[np.ix_(order, order)]).sum():
                        order = new
        spot = spot[order]
        head[big] = big
        at[big] = spot
        if len(small):
            tie = W[np.ix_(small, big)] / np.sqrt(size[big] + 1)
            lone = tie.max(1) <= 0
            to = np.where(lone, own.integers(0, len(big), len(small)), tie.argmax(1))
            head[small] = big[to]
            away = own.normal(size=(len(small), 3))
            at[small] = spot[to] + away / np.linalg.norm(away, axis=1)[:, None] * own.uniform(.09, .25, (len(small), 1))
        # No two clouds share a shape: each is squeezed along directions of its own.
        turn = np.linalg.qr(own.normal(size=(3, 3)))[0]
        at[i] = at[i] @ turn * [1.06, own.uniform(.72, .95), own.uniform(.6, .85)] @ turn.T
        far = np.linalg.norm(at[i], axis=1)
        at[i] = C[k] + at[i] * (np.minimum(1, .93 / np.maximum(far, 1e-6)) * rad[k])[:, None]
    return np.c_[C, rad], at, head
