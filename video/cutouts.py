"""Cuts the balloon, stage and garden characters out of public/adventures.png.  usage: python cutouts.py <work folder>"""
import cv2, sys, numpy as np
W = sys.argv[1]; A = cv2.imread('public/adventures.png'); FG, BG, PF, PB = cv2.GC_FGD, cv2.GC_BGD, cv2.GC_PR_FGD, cv2.GC_PR_BGD
def grab(im, rect, fg, bg):
    m = np.full(im.shape[:2], BG, np.uint8); x, y, w, h = rect; m[y:y + h, x:x + w] = PB
    for shapes, v in ((fg, FG), (bg, BG)):
        for s in shapes:
            if s[0] == 'e': cv2.ellipse(m, s[1:3], s[3:5], 0, 0, 360, v, -1)
            elif s[0] == 'l': cv2.line(m, s[1:3], s[3:5], v, s[5])
            else: cv2.fillPoly(m, [np.array(s[1])], v)
    cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 7, cv2.GC_INIT_WITH_MASK)
    return ((m == FG) | (m == PF)).astype(np.uint8)
def biggest(a, area=2500):
    k, l, s, _ = cv2.connectedComponentsWithStats(a); return np.isin(l, [i for i in range(1, k) if s[i, 4] > area]).astype(np.uint8)
def save(name, im, a):
    a = cv2.GaussianBlur(cv2.erode(a, np.ones((2, 2))) * 255, (0, 0), 1)
    core = cv2.erode((a > 250).astype(np.uint8), np.ones((3, 3)))          # pull inner colours outwards: no halo
    _, lab = cv2.distanceTransformWithLabels(1 - core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(core); lut = np.zeros((lab.max() + 1, 2), int); lut[lab[ys, xs]] = np.c_[ys, xs]; near = im[lut[lab][..., 0], lut[lab][..., 1]]
    cv2.imwrite(f'{W}/{name}.png', np.dstack([np.where(core[..., None] > 0, im, near), a]))
def hsv(im): return cv2.split(cv2.cvtColor(im, cv2.COLOR_BGR2HSV))

b = A[:512, :768].copy(); h, s, v = hsv(b)
sky = ((h > 84) & (h < 112) & (s > 70)) | ((v > 200) & (h > 84) & (h < 115) & (s > 25)); a = (~sky).astype(np.uint8)
a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3))); a[508:] = 0; a[270:405, :192] = 0; a[270:405, :212][s[270:405, :212] < 70] = 0; a = biggest(a, 40000)
holes = biggest(1 - a, 60); save('balloon', b, np.where((1 - a) & (1 - holes), 1, a).astype(np.uint8))

t = A[512:, 768:].copy(); h, s, v = hsv(t); blue = (h > 98) & (h < 124) & (s > 150)
gems = [('e', 172, 97, 9, 11), ('e', 252, 70, 7, 10), ('e', 213, 72, 14, 18)]
cape = ('p', [[146, 200], [190, 200], [205, 330], [150, 385], [100, 358], [148, 335]])
wing1 = ('p', [[394, 166], [440, 188], [468, 235], [440, 250], [430, 302], [406, 292], [416, 250], [396, 215]]); wing2 = ('p', [[562, 218], [648, 192], [667, 202], [640, 242], [585, 264]])
keep = np.zeros(t.shape[:2], np.uint8); [cv2.fillPoly(keep, [np.array(q[1])], 1) for q in (wing1, wing2, cape)]; [cv2.ellipse(keep, q[1:3], q[3:5], 0, 0, 360, 1, -1) for q in [*gems, ('e', 250, 140, 48, 45)]]
a = grab(t, (20, 10, 740, 495), [*gems, ('l', 152, 112, 250, 78, 18), ('e', 250, 140, 45, 45), ('e', 245, 250, 50, 90), ('l', 120, 130, 150, 170, 14), ('l', 210, 340, 205, 440, 30), ('l', 290, 340, 300, 440, 30), ('e', 520, 120, 45, 40), ('e', 525, 220, 35, 40), ('e', 530, 310, 70, 50), ('l', 440, 80, 470, 190, 8), ('l', 590, 265, 680, 290, 8), ('l', 610, 380, 690, 440, 10), ('l', 530, 360, 530, 450, 14), ('e', 421, 70, 15, 15), cape, wing1, wing2],
         [('e', 450, 60, 12, 22), ('e', 370, 250, 25, 120), ('l', 10, 250, 10, 200, 20)])
a[blue & (keep == 0) & (np.mgrid[:512, :768][0] < 440)] = 0; a[:, :60][:430] = 0; a[:425, 700:] = 0; a[420:437, :86] = 0; a[420:437, 676:] = 0
floor = np.zeros_like(a); cv2.ellipse(floor, (385, 470), (338, 34), 0, 0, 360, 1, -1); a[437:] = floor[437:]
save('stage', t, biggest(cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3))), 300))

n = A[512:, :768].copy(); h, s, v = hsv(n)
a = grab(n, (100, 60, 520, 450), [('e', 320, 170, 50, 55), ('e', 290, 120, 70, 35), ('e', 330, 300, 60, 50), ('e', 300, 400, 130, 55), ('e', 500, 290, 40, 45), ('e', 515, 400, 45, 60), ('e', 200, 230, 35, 45), ('e', 420, 220, 30, 40)], [('e', 480, 120, 60, 60), ('e', 620, 200, 40, 150)])
keep = cv2.ellipse(np.zeros_like(a), (292, 150), (78, 58), 0, 0, 360, 1, -1); a[(h > 78) & (h < 122) & (s > 105) & (v > 28) & (v < 150) & (keep == 0)] = 0; a[330:412, 543:] = 0
a = cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3))), cv2.MORPH_CLOSE, np.ones((5, 5))); save('night', n, biggest(a, 6000))
