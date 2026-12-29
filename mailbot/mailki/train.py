# Trainiert die Mail-KI: Merkmale per Hashing, multinomiale logistische Regression mit numpy.
import json, re, base64, sys, numpy as np
sys.path.insert(0, ".")
from data import make
from testset import TEST
D = 8192; CLASSES = ["kunde", "presse", "privat", "massen", "heikel"]

def norm(t):
    t = t.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss").replace("€", " eur ")
    t = re.sub(r"[0-9]", "0", t)
    return re.sub(r"[^a-z0@]+", " ", t).split()

def fnv(s):
    h = 0x811c9dc5
    for c in s.encode():
        h ^= c; h = (h * 0x01000193) & 0xffffffff
    return h

def feats(subject, body):
    v = {}
    def add(k):
        i = fnv(k) % D; v[i] = v.get(i, 0) + 1
    ws = [w for w in norm(body) if len(w) > 1][:300]
    for w in ws: add("w:" + w)
    for a, b in zip(ws, ws[1:]): add("b:" + a + "_" + b)
    for w in ws:
        p = " " + w + " "
        for j in range(len(p) - 3): add("c:" + p[j:j + 4])
    for w in norm(subject):
        if len(w) > 1: add("s:" + w)
    x = np.zeros(D, np.float32)
    for i, c in v.items(): x[i] = np.log1p(c)
    n = np.linalg.norm(x); return x / n if n else x

data = make()
X = np.stack([feats(s, b) for s, b, _ in data]); Y = np.array([CLASSES.index(c) for _, _, c in data])
Xt = np.stack([feats(s, b) for s, b, _ in TEST]); Yt = np.array([CLASSES.index(c) for _, _, c in TEST])
K = len(CLASSES); W = np.zeros((D, K), np.float32); bias = np.zeros(K, np.float32)
cw = len(Y) / (K * np.bincount(Y, minlength=K))
lr, lam = 2.0, 3e-4
for ep in range(400):
    z = X @ W + bias; z -= z.max(1, keepdims=True); p = np.exp(z); p /= p.sum(1, keepdims=True)
    g = p.copy(); g[np.arange(len(Y)), Y] -= 1; g *= cw[Y][:, None]
    W -= lr * (X.T @ g / len(Y) + lam * W); bias -= lr * g.mean(0)
def predict(Xs):
    z = Xs @ W + bias; z -= z.max(1, keepdims=True); p = np.exp(z); return p / p.sum(1, keepdims=True)
tr = (predict(X).argmax(1) == Y).mean(); pt = predict(Xt)
print(f"Training: {tr:.3f}  handgeschriebener Test: {(pt.argmax(1) == Yt).mean():.3f} ({(pt.argmax(1) == Yt).sum()}/{len(Yt)})")
for (s, b, c), pr in zip(TEST, pt):
    if CLASSES[pr.argmax()] != c: print("  FALSCH:", c, "->", CLASSES[pr.argmax()], f"{pr.max():.2f}", (s + " | " + b)[:80])
# Quantisieren auf int8 pro Klasse
scale = np.abs(W).max(0) / 127.0
Q = np.round(W / scale).astype(np.int8)
Wq = Q.astype(np.float32) * scale
zq = Xt @ Wq + bias
print("nach Quantisierung gleich:", (zq.argmax(1) == pt.argmax(1)).mean())
json.dump({"D": D, "classes": CLASSES, "scale": scale.tolist(), "bias": bias.tolist(),
           "w": base64.b64encode(Q.tobytes()).decode()}, open("../src/mailki-model.json", "w"))
json.dump([{"s": s, "b": b, "p": [round(float(x), 4) for x in pr]} for (s, b, c), pr in zip(TEST, predict(Xt))], open("parity.json", "w"))
import os; print("Modellgröße:", os.path.getsize("../src/mailki-model.json") // 1024, "KB")
