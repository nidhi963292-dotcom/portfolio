"""Enhanced script to build NIDHI finale assets and composite."""

import os
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "public", "fin")
os.makedirs(OUT_DIR, exist_ok=True)

PORTRAIT_PATH = r"C:\Users\nidhi\.gemini\antigravity-ide\brain\36e84d12-7327-49fd-8c4a-2ffe5c080e55\nidhi_cinematic_portrait_1789409154447.jpg"
ORIGINAL_PORTRAIT = r"C:\Users\nidhi\.gemini\antigravity-ide\brain\36e84d12-7327-49fd-8c4a-2ffe5c080e55\.user_uploaded\media_1789408908433.jpg"

W, H = 1600, 900

def create_nidhi_plate():
    # 1. Base dark background with rich red atmosphere
    base = Image.new("RGB", (W, H), (8, 2, 4))
    
    y_coords, x_coords = np.mgrid[0:H, 0:W]
    
    # Atmospheric red clouds & volumetric glows
    fog_np = np.zeros((H, W, 3), dtype=np.float32)
    dist_center = np.sqrt(((x_coords - W*0.5)/(W*0.48))**2 + ((y_coords - H*0.52)/(H*0.45))**2)
    glow = np.clip(1.0 - dist_center, 0, 1) ** 1.5
    
    fog_np[:, :, 0] = glow * 210.0   # Crimson Red
    fog_np[:, :, 1] = glow * 22.0    # Green
    fog_np[:, :, 2] = glow * 16.0    # Blue
    
    # Layered smoke noise
    np.random.seed(101)
    noise1 = np.random.normal(0, 1, (H // 16, W // 16))
    noise_img1 = Image.fromarray(((noise1 - noise1.min()) / (noise1.max() - noise1.min()) * 255).astype(np.uint8))
    noise_img1 = noise_img1.resize((W, H), Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(32))
    noise_np1 = np.array(noise_img1, dtype=np.float32) / 255.0
    
    fog_np[:, :, 0] += noise_np1 * glow * 65.0
    fog_np[:, :, 1] += noise_np1 * glow * 12.0
    
    # 2. Render giant distressed NIDHI typography
    font_path = "C:/Windows/Fonts/impact.ttf"
    if not os.path.exists(font_path):
        font_path = "C:/Windows/Fonts/arialbd.ttf"
    
    font_size = 760
    font = ImageFont.truetype(font_path, font_size)
    
    word = "NIDHI"
    dummy_img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(dummy_img)
    
    letter_widths = []
    for ch in word:
        bbox = draw.textbbox((0, 0), ch, font=font)
        letter_widths.append(bbox[2] - bbox[0])
    
    target_total_w = 1450
    char_spacing = (target_total_w - sum(letter_widths)) / (len(word) - 1)
    
    letters_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ldraw = ImageDraw.Draw(letters_layer)
    
    cur_x = (W - target_total_w) / 2
    for i, ch in enumerate(word):
        bbox = ldraw.textbbox((0, 0), ch, font=font)
        ch_w = bbox[2] - bbox[0]
        ch_h = bbox[3] - bbox[1]
        
        ch_img = Image.new("RGBA", (ch_w + 40, ch_h + 40), (0, 0, 0, 0))
        cdraw = ImageDraw.Draw(ch_img)
        cdraw.text((-bbox[0] + 20, -bbox[1] + 20), ch, font=font, fill=(255, 255, 255, 255))
        
        # Scale to 780px tall block letters
        scaled_ch = ch_img.resize((int(ch_w * 0.98), 780), Image.Resampling.LANCZOS)
        letters_layer.paste(scaled_ch, (int(cur_x), 60), scaled_ch)
        cur_x += ch_w * 0.98 + char_spacing + 10

    letters_np = np.array(letters_layer)
    alpha = letters_np[:, :, 3] / 255.0
    
    grad = np.zeros((H, W, 3), dtype=np.float32)
    for y in range(H):
        t = np.clip((y - 60) / (840 - 60), 0.0, 1.0)
        if t < 0.32:
            p = t / 0.32
            r = 250 * (1 - p) + 230 * p
            g = 230 * (1 - p) + 48 * p
            b = 230 * (1 - p) + 52 * p
        else:
            p = (t - 0.32) / 0.68
            r = 230 * (1 - p) + 120 * p
            g = 48 * (1 - p) + 12 * p
            b = 52 * (1 - p) + 16 * p
        grad[y, :, 0] = r
        grad[y, :, 1] = g
        grad[y, :, 2] = b
        
    grunge_path = os.path.join(ROOT, "public", "tex", "grunge.png")
    if os.path.exists(grunge_path):
        grunge = Image.open(grunge_path).convert("L").resize((W, H))
        grunge_np = np.array(grunge, dtype=np.float32) / 255.0
        grad = grad * (0.65 + 0.45 * grunge_np[:, :, None])
    
    comp_np = fog_np.copy()
    for c in range(3):
        comp_np[:, :, c] = comp_np[:, :, c] * (1.0 - alpha * 0.96) + grad[:, :, c] * (alpha * 0.96)
    
    # Soft vignette
    vignette = np.clip(1.0 - (((x_coords - W*0.5)/(W*0.54))**2 + ((y_coords - H*0.5)/(H*0.54))**2)**0.9, 0, 1)
    comp_np = comp_np * vignette[:, :, None]
    
    plate_img = Image.fromarray(np.clip(comp_np, 0, 255).astype(np.uint8))
    plate_out = os.path.join(OUT_DIR, "plate.jpg")
    plate_img.save(plate_out, quality=95)
    
    # Also save to root Footer image.jpg for consistency
    plate_img.save(os.path.join(ROOT, "Footer image.jpg"), quality=95)
    print(f"Created plate: {plate_out}")
    return plate_out


def create_nidhi_cutout():
    src_path = PORTRAIT_PATH if os.path.exists(PORTRAIT_PATH) else ORIGINAL_PORTRAIT
    im = Image.open(src_path).convert("RGBA")
    w, h = im.size
    
    # Crop to Nidhi's figure in center
    # In nidhi_cinematic_portrait (1376x768):
    # Head and torso are roughly at x: 420 to 950 (width 530), y: 50 to 768 (height 718)
    crop_x0 = int(w * 0.28)
    crop_x1 = int(w * 0.72)
    crop_y0 = int(h * 0.05)
    crop_y1 = h
    
    cropped = im.crop((crop_x0, crop_y0, crop_x1, crop_y1))
    cw, ch = cropped.size
    crop_np = np.array(cropped)
    
    # Create feathered alpha mask for figure
    y_grid, x_grid = np.mgrid[0:ch, 0:cw]
    cx = cw * 0.50
    dx = np.abs(x_grid - cx) / (cw * 0.46)
    dy = np.abs(y_grid - ch * 0.45) / (ch * 0.52)
    
    dist = np.sqrt(dx**2 + dy**2)
    alpha_mask = np.clip(1.0 - (dist - 0.42) / 0.40, 0, 1)
    
    # Bottom stays full opacity
    alpha_mask[int(ch * 0.75):, :] = np.clip(alpha_mask[int(ch * 0.75):, :] * 1.3, 0, 1)
    
    # Gaussian blur for soft natural smoke blend
    mask_img = Image.fromarray((alpha_mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))
    mask_np = np.array(mask_img, dtype=np.float32) / 255.0
    
    out_rgba = crop_np.copy()
    out_rgba[:, :, 3] = np.clip(mask_np * 255, 0, 255).astype(np.uint8)
    
    cutout = Image.fromarray(out_rgba)
    
    # Sized to frame coordinates: target height ~760px
    target_h = 760
    target_w = int(target_h * (cw / ch))
    cutout = cutout.resize((target_w, target_h), Image.Resampling.LANCZOS)
    
    man_out = os.path.join(OUT_DIR, "man.png")
    cutout.save(man_out)
    
    # Also create person.png for Scene 4 Gallery & figure.png for Scene 3
    person_out = os.path.join(ROOT, "public", "projects", "person.png")
    cutout.save(person_out)
    figure_out = os.path.join(ROOT, "public", "years", "figure.png")
    cutout.save(figure_out)
    
    # Update fin.json
    x0 = int(800 - target_w * 0.5)
    y0 = 140
    fin_meta = {
        "man": [x0, y0, target_w, target_h],
        "size": [1600, 900]
    }
    with open(os.path.join(OUT_DIR, "fin.json"), "w") as f:
        json.dump(fin_meta, f)
        
    print(f"Created man.png ({target_w}x{target_h}) at {man_out}")
    print(f"Updated fin.json: {fin_meta}")


if __name__ == "__main__":
    create_nidhi_plate()
    create_nidhi_cutout()
