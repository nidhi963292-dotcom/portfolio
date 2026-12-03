"""Build NIDHI hero packed texture (1024x1280) directly from Scene 2's avatar."""

import json
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_UNIVERSE = os.path.join(ROOT, "public", "media", "universe.jpg")
OUT_DIR = os.path.join(ROOT, "public", "media")
os.makedirs(OUT_DIR, exist_ok=True)


def build_packed_hero():
    im = Image.open(SRC_UNIVERSE).convert("RGB")
    # Crop Nidhi's standing figure from the 1376x768 Scene 2 artwork
    crop = im.crop((575, 135, 805, 690))
    arr = np.array(crop, dtype=np.float32)
    H, W, _ = arr.shape
    R, G, B = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    red_ex = R - np.maximum(G, B)
    lum = 0.299 * R + 0.587 * G + 0.114 * B
    rb = R - B
    yy, xx = np.mgrid[0:H, 0:W]

    # Skin protection (face, neck, hands)
    is_skin = (G > 36.0) & (B > 22.0) & (red_ex < 78.0) & ((R - G) < 82.0)

    bg_upper = (yy < 410) & (red_ex > 40.0) & ((R + 1.0) / (G + 10.0) > 2.25) & (G < 82.0) & (R > 72.0)
    bg_ribbon = (R > 132.0) & (red_ex > 70.0) & (B < 100.0)
    bg_floor = (yy >= 395) & ((rb > 15.0) | (lum > 18.0))

    bg_seed = bg_upper | bg_ribbon | bg_floor
    bg_seed[:, :12] = True
    bg_seed[:, -12:] = True
    bg_seed[:10, :] = True
    bg_seed[-4:, :] = True

    face_protect = ((xx - 114) ** 2 / 26.0 ** 2 + (yy - 62) ** 2 / 44.0 ** 2) < 1.0
    shoulder_protect = ((xx - 73) ** 2 / 16.0 ** 2 + (yy - 138) ** 2 / 24.0 ** 2) < 1.0
    trouser_left_protect = (yy >= 445) & (yy <= 535) & (xx >= 74) & (xx <= 104) & (lum < 12.0)
    bg_seed[face_protect | shoulder_protect | trouser_left_protect | is_skin] = False
    bg_seed[(R < 52.0) & (lum < 28.0) & (yy < 420)] = False

    border = np.zeros((H, W), dtype=bool)
    border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
    bg_conn = ndimage.binary_propagation(border & bg_seed, mask=bg_seed, structure=np.ones((3, 3)))

    # Right hip outer red haze
    hip_roi = (yy >= 332) & (yy <= 405) & (xx >= 158) & (xx <= 185) & (red_ex > 26.0) & (R > 54.0) & (~is_skin)
    bg_conn |= ndimage.binary_propagation(border & (bg_seed | hip_roi), mask=(bg_seed | hip_roi), structure=np.ones((3, 3)))

    # Leg gap
    gap_mask = (bg_upper | bg_ribbon | ((yy >= 395) & ((rb > 12.5) | (lum > 15.5)))) & (~is_skin) & (~trouser_left_protect)
    roi_leg = (yy >= 310) & (yy <= 535) & (xx >= 97) & (xx <= 142)
    cand_leg = gap_mask & roi_leg
    if cand_leg.any():
        scores = red_ex * cand_leg
        py, px = np.unravel_index(np.argmax(scores), scores.shape)
        pt = np.zeros((H, W), dtype=bool)
        pt[py, px] = True
        bg_conn |= ndimage.binary_propagation(pt, mask=(bg_seed | (roi_leg & gap_mask)), structure=np.ones((3, 3)))

    body = ~bg_conn
    lab, n = ndimage.label(body)
    sizes = ndimage.sum(body, lab, range(1, n + 1))
    body = lab == (np.argmax(sizes) + 1)

    # Fill tiny enclosed holes (< 650 px)
    inv = ~body
    ilab, inum = ndimage.label(inv)
    isizes = ndimage.sum(inv, ilab, range(1, inum + 1))
    for k in range(1, inum + 1):
        if isizes[k - 1] < 650:
            body[ilab == k] = True

    # Cut out the red arm-to-waist triangle after hole-filling
    roi_arm = (yy >= 175) & (yy <= 290) & (xx >= 143) & (xx <= 165)
    arm_red = roi_arm & (red_ex > 18.0) & (R > 40.0) & (R > G * 2.05) & (~is_skin)
    if arm_red.any():
        scores = red_ex * arm_red
        py, px = np.unravel_index(np.argmax(scores), scores.shape)
        pt = np.zeros((H, W), dtype=bool)
        pt[py, px] = True
        arm_hole = ndimage.binary_propagation(pt, mask=arm_red, structure=np.ones((3, 3)))
        body[arm_hole] = False

    body = ndimage.binary_closing(body, structure=np.ones((3, 3)))

    alpha = body.astype(np.float32)
    alpha = ndimage.gaussian_filter(alpha, sigma=0.75)
    alpha = np.clip((alpha - 0.16) / 0.68, 0.0, 1.0)
    alpha *= np.clip((H - yy) / 6.0, 0.0, 1.0)

    edge = (alpha > 0.02) & (alpha < 0.78)
    clean = arr.copy()
    clean[edge, 0] = np.minimum(clean[edge, 0], np.maximum(G[edge], B[edge]) * 2.1 + 38.0)

    ys, xs = np.nonzero(alpha > 0.15)
    y0, y1 = max(0, ys.min() - 4), min(H, ys.max() + 4)
    x0, x1 = max(0, xs.min() - 4), min(W, xs.max() + 4)

    sub_rgb = Image.fromarray(np.clip(clean[y0:y1, x0:x1], 0, 255).astype(np.uint8))
    sub_a = Image.fromarray(np.clip(alpha[y0:y1, x0:x1] * 255, 0, 255).astype(np.uint8))

    FW, FH = 512, 1280
    target_h = 1080
    target_w = int(round(target_h * ((x1 - x0) / (y1 - y0))))
    sub_rgb_rs = np.array(sub_rgb.resize((target_w, target_h), Image.Resampling.LANCZOS), dtype=np.float32)
    sub_a_rs = np.array(sub_a.resize((target_w, target_h), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0

    pos_x = (FW - target_w) // 2
    pos_y = 100

    frame_rgb = np.zeros((FH, FW, 3), dtype=np.float32)
    frame_a = np.zeros((FH, FW), dtype=np.float32)
    frame_rgb[pos_y:pos_y + target_h, pos_x:pos_x + target_w] = sub_rgb_rs * sub_a_rs[:, :, None]
    frame_a[pos_y:pos_y + target_h, pos_x:pos_x + target_w] = sub_a_rs

    packed = np.zeros((FH, FW * 2, 3), dtype=np.uint8)
    packed[:, :FW, :] = np.clip(frame_rgb, 0, 255).astype(np.uint8)
    ag = np.clip(frame_a * 255, 0, 255).astype(np.uint8)
    packed[:, FW:, 0] = ag
    packed[:, FW:, 1] = ag
    packed[:, FW:, 2] = ag

    out_hero_jpg = os.path.join(OUT_DIR, "hero.jpg")
    Image.fromarray(packed).save(out_hero_jpg, quality=96)
    print(f"Saved packed hero texture: {out_hero_jpg} ({FW * 2}x{FH})")

    bbox = [
        round(pos_x / FW, 4),
        round(pos_y / FH, 4),
        round((pos_x + target_w) / FW, 4),
        round((pos_y + target_h) / FH, 4),
    ]
    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    manifest_data = {
        "clips": {
            "hero": {
                "name": "hero",
                "frames": 120,
                "w": FW,
                "h": FH,
                "poster": "hero.jpg",
                "packed": "side-by-side: colour | matte",
                "track": [bbox for _ in range(120)],
            }
        }
    }
    with open(manifest_path, "w") as f:
        json.dump(manifest_data, f, indent=2)
    print(f"Updated manifest.json: {manifest_path} bbox={bbox}")


if __name__ == "__main__":
    build_packed_hero()
