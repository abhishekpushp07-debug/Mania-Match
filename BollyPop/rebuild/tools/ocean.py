"""Render the underwater UI background. Requires NumPy, SciPy, and Pillow."""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates


WIDTH, HEIGHT = 1920, 1280


def smoothstep(lower, upper, value):
    amount = np.clip((value - lower) / (upper - lower), 0, 1)
    return amount * amount * (3 - 2 * amount)


def field(random, columns, rows, x, y):
    samples = random.normal(size=(rows + 4, columns + 4)).astype(np.float32)
    return map_coordinates(samples, [y * rows + 2, x * columns + 2], order=3)


def surface(random):
    """Project waves onto a plane and accumulate the refracted light."""
    columns, rows = 1200, 720
    y, x = np.indices((rows, columns), dtype=np.float32)
    height = np.zeros_like(x)
    for wavelength, amplitude, angle in [
        (196, 1.31, 0.79),
        (173, 1.00, 2.32),
        (116, 0.62, 1.49),
        (91, 0.51, 0.20),
        (67, 0.25, 2.83),
        (49, 0.14, 1.96),
        (35, 0.07, 0.98),
    ]:
        coordinate = x * np.cos(angle) + y * np.sin(angle)
        variation = np.sin(x / 134 + y / 107 + random.uniform(0, 6))
        phase = coordinate * (2 * np.pi / wavelength) + 1.35 * variation
        height += amplitude * np.sin(phase + random.uniform(0, 6))

    slope_y, slope_x = np.gradient(height)
    projected_x = x - 1240 * slope_x
    projected_y = y - 1240 * slope_y
    left = np.floor(projected_x).astype(np.int32)
    top = np.floor(projected_y).astype(np.int32)
    fraction_x = projected_x - left
    fraction_y = projected_y - top
    density = np.zeros_like(height)
    # Bilinear splatting keeps the refracted folds free of sampling holes.
    for offset_x, weight_x in enumerate((1 - fraction_x, fraction_x)):
        for offset_y, weight_y in enumerate((1 - fraction_y, fraction_y)):
            np.add.at(
                density,
                ((top + offset_y) % rows, (left + offset_x) % columns),
                weight_x * weight_y,
            )

    caustics = np.log1p(gaussian_filter(density, 2.3))
    reflected = 0.53 * height - 8.4 * slope_y + 3.7 * slope_x
    return caustics, gaussian_filter(reflected, 5)


def color_layer(canvas, strength, color):
    canvas += strength[:, :, None] * np.asarray(color, dtype=np.float32)


def water_color(random, x, y):
    canvas = np.full((*x.shape, 3), [2.2, 6.0, 19.0], dtype=np.float32)
    center = 0.44 - 0.12 * y
    right_shadow = 1 - 0.65 * smoothstep(0.63, 1.02, x)
    halo = np.exp(-((x - center) / (0.31 + 0.17 * y)) ** 2) * right_shadow
    mist = field(random, 5, 4, x, y)
    drift = field(random, 16, 10, x, y)

    color_layer(canvas, np.exp(-4.1 * y) * (0.63 + 0.37 * halo), [0, 29, 60])
    color_layer(canvas, np.exp(-5.2 * y) * halo, [4, 51, 58])
    color_layer(
        canvas,
        np.exp(-((y - 0.24) / 0.38) ** 2) * halo * (1 - 0.68 * y),
        [2, 10, 23],
    )
    color_layer(canvas, (mist * 0.68 + drift * 0.14) * np.exp(-2.35 * y), [1, 5, 9])
    color_layer(canvas, np.exp(-((x - 0.18) / 0.30) ** 2) * (1 - y), [0, 2, 8])
    color_layer(canvas, (1 - right_shadow) * np.exp(-2 * y), [-1, -5, -9])
    return canvas, halo, mist


def add_surface(canvas, random, x, y, halo, mist):
    caustics, reflected = surface(random)
    rows, columns = caustics.shape
    distance = np.clip(y / 0.28, 0, 1)
    surface_x = (x - 0.45) * (0.83 + 0.47 * distance) + 0.47
    surface_y = 0.08 + 0.51 * distance + 0.33 * distance**2 + 0.025 * mist
    coords = [surface_y * rows, surface_x * columns]
    glints = map_coordinates(caustics, coords, order=1, mode="grid-wrap")
    reflection = map_coordinates(reflected, coords, order=1, mode="grid-wrap")

    surface_light = (0.10 + 0.90 * halo) * np.exp(-4.0 * distance)
    surface_light *= 0.64 + 0.36 * smoothstep(0, 0.24, distance)
    surface_light *= 1 - smoothstep(0.73, 1, distance)
    color_layer(canvas, np.exp(-4.9 * distance) * halo, [1, 17, -33])
    color_layer(canvas, surface_light * (0.66 + 0.26 * mist), [6, 49, 35])
    color_layer(canvas, surface_light * smoothstep(-1.6, 1.7, reflection), [14, 64, 41])
    color_layer(canvas, surface_light * smoothstep(0.39, 1.67, glints), [34, 89, 63])
    shimmer = smoothstep(0.75, 2.1, glints) * smoothstep(-1.0, 1.6, reflection)
    color_layer(canvas, surface_light * shimmer, [49, 73, 57])


def add_shafts(canvas, random, x, y, mist):
    rays = np.zeros_like(x)
    glows = np.zeros_like(x)
    # Each source casts a group of softly overlapping beams through the water.
    for origin, slope, fan, light in [
        (0.12, -0.27, 0.18, 0.22),
        (0.21, -0.12, 0.12, 0.38),
        (0.35, 0.03, 0.18, 0.62),
        (0.49, 0.20, 0.16, 0.51),
        (0.62, 0.25, 0.13, 0.38),
        (0.72, 0.37, 0.12, 0.17),
    ]:
        for _ in range(6):
            start = origin + random.uniform(-0.024, 0.024)
            tilt = slope + random.uniform(-fan, fan)
            width = random.uniform(0.005, 0.022) + y * random.uniform(0.006, 0.053)
            offset = x - start - tilt * y
            rays += light * random.uniform(0.22, 0.75) * np.exp(-(offset / width) ** 2)
        glow_width = 0.055 + y * 0.15
        glows += light * np.exp(-((x - origin - slope * y) / glow_width) ** 2)

    scatter = np.exp(-3.9 * y) * (0.84 + 0.15 * mist)
    color_layer(canvas, scatter * rays, [1.7, 21, 26])
    color_layer(canvas, scatter * glows, [1.2, 10, 15])
    color_layer(canvas, scatter * glows**2, [0.5, 3, 4])


def add_particles(canvas, random):
    for _ in range(285):
        x = random.uniform(0, WIDTH)
        y = HEIGHT * random.beta(1.18, 2.2)
        radius = random.uniform(0.37, 1.67)
        intensity = random.uniform(0.12, 0.85) ** 1.65
        if random.random() < 0.055:
            radius = random.uniform(2.2, 4.5)
            intensity *= 0.47
        # The darker areas receive fewer visible particles.
        intensity *= np.exp(-1.95 * y / HEIGHT)
        intensity *= 1 - 0.65 * np.exp(-((x / WIDTH - 0.48) / 0.22) ** 2)
        reach = np.ceil(radius * 3).astype(int)
        left, right = max(0, int(x) - reach), min(WIDTH, int(x) + reach + 1)
        top, bottom = max(0, int(y) - reach), min(HEIGHT, int(y) + reach + 1)
        offsets_y, offsets_x = np.ogrid[top:bottom, left:right]
        distance = (offsets_x - x) ** 2 + (offsets_y - y) ** 2
        opacity = intensity * np.exp(-distance / (2 * radius**2))
        color_layer(canvas[top:bottom, left:right], opacity, [35, 79, 92])


def main():
    random = np.random.default_rng(42)
    y, x = np.indices((HEIGHT, WIDTH), dtype=np.float32)
    x /= WIDTH - 1
    y /= HEIGHT - 1
    canvas, halo, mist = water_color(random, x, y)
    add_surface(canvas, random, x, y, halo, mist)
    add_shafts(canvas, random, x, y, mist)
    add_particles(canvas, random)

    # Dither the long blue gradients ahead of conversion to eight-bit color.
    noise = random.normal(0, 0.48, (HEIGHT, WIDTH)).astype(np.float32)
    pixels = np.clip(np.rint(canvas + noise[:, :, None]), 0, 255).astype(np.uint8)
    target = Path(__file__).resolve().parents[1] / "public" / "ocean.webp"
    Image.fromarray(pixels).save(target, quality=98, method=6)


if __name__ == "__main__":
    main()
