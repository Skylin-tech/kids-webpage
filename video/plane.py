"""Splits public/flight.png into a plane without blades and a separate propeller.  usage: python plane.py <out folder>"""
import cv2, sys, numpy as np
im = cv2.imread('public/flight.png', -1); H, W = im.shape[:2]; cx, cy = 312, 806
hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV)
yy, xx = np.mgrid[:H, :W]; r = np.hypot(xx - cx, yy - cy)
teal = ((hsv[..., 0] > 62) & (hsv[..., 0] < 105) & (hsv[..., 1] > 55) & (im[..., 3] > 40) & (r < 350)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(teal)
m = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 3000]).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((21, 21)))
hub = (r < 76).astype(np.uint8)
prop = im.copy(); soft = cv2.GaussianBlur(((m | hub) * 255).astype(np.uint8), (5, 5), 0); prop[..., 3] = np.minimum(prop[..., 3], soft)
R = 345; pad = cv2.copyMakeBorder(prop, R, R, R, R, cv2.BORDER_CONSTANT); cv2.imwrite(sys.argv[1] + '/prop.png', pad[cy:cy + 2 * R, cx:cx + 2 * R])
hole = cv2.dilate(m, np.ones((17, 17))); pre = im.astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255
body = pre.copy(); known = 1 - hole
for a in (60, -60, 45, -45, 75, -75):                       # borrow the gap between two blades
    M = cv2.getRotationMatrix2D((cx, cy), a, 1)
    rot = cv2.warpAffine(pre, M, (W, H)); ok = cv2.warpAffine(known, M, (W, H), flags=cv2.INTER_NEAREST)
    f = (hole > 0) & (ok > 0) & (r < 195); body[f] = rot[f]; hole[f] = 0
a = im[..., 3].copy(); left = (hole > 0) & (xx < cx + 60); body[left] = 0; hole[left] = 0
u = np.clip(np.where(body[..., 3:] > 0, body[..., :3] * 255 / np.maximum(body[..., 3:], 1), 0), 0, 255).astype(np.uint8)
u = cv2.inpaint(u, hole, 9, cv2.INPAINT_TELEA); al = body[..., 3].astype(np.uint8)
cv2.imwrite(sys.argv[1] + '/plane.png', np.dstack([u, al]))
