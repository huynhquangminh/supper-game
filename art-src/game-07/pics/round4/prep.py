"""Game 07 Ghép Tranh — round 4 pictures (user 2026-12-27, the user's own photos of 5 square tiles).
Straightens each tile from its 4 painted corners (perspective warp), trims 3.5 % so the rounded corners
and the photo background never show, upscales to 720x720 (Lanczos + light sharpen).
Usage: python3 prep.py <src_dir> <out_dir>   (src: new1..new5.png)"""
import sys, os, cv2, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
S = 720
# painted top face corners in the source photo: TL, TR, BR, BL (photo pixels)
CORNERS = {
    1: [(26, 21), (226, 19), (229, 155), (28, 161)],     # Hồ Gươm
    2: [(22, 18), (246, 17), (267, 200), (38, 208)],     # Ngựa Hổ Tăng Long (tiger + dragon)
    3: [(22, 12), (240, 10), (248, 190), (14, 192)],     # Sài Gòn
    4: [(44, 12), (362, 12), (362, 330), (44, 330)],     # Lăng Bác (photo cut at the bottom: centre square)
    5: [(20, 12), (386, 12), (386, 378), (20, 378)],     # Chăn trâu thổi sáo (Đông Hồ)
}
TRIM = 0.035
os.makedirs(OUT, exist_ok=True)
for i, c in CORNERS.items():
    im = cv2.imread(os.path.join(SRC, f'new{i}.png'), cv2.IMREAD_COLOR)
    big = 4                                                    # warp at 4x the target size, then shrink: smoother
    W = S * big
    a, b = TRIM * W, (1 - TRIM) * W
    # map the trimmed square back to the photo: corners of the full face -> [-t, 1+t] of the output
    src = np.float32(c)
    full = np.float32([[0, 0], [W, 0], [W, W], [0, W]])
    M = cv2.getPerspectiveTransform(src, full)
    warped = cv2.warpPerspective(im, M, (W, W), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    crop = warped[int(a):int(b), int(a):int(b)]
    out = cv2.resize(crop, (S, S), interpolation=cv2.INTER_AREA)
    blur = cv2.GaussianBlur(out, (0, 0), 1.2)
    out = cv2.addWeighted(out, 1.45, blur, -0.45, 0)           # light unsharp mask
    cv2.imwrite(os.path.join(OUT, f'pic{24 + i}.png'), out)
    print('pic%d' % (24 + i), out.shape)
