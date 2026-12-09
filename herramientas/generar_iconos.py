"""Genera los íconos provisionales (semáforo sobre fondo negro de ro.void) sin librerías externas.
Uso: python -I herramientas/generar_iconos.py  (desde la carpeta app-semaforo)"""
import os, struct, zlib, sys

NEGRO = (0x10, 0x10, 0x14); GRAFITO = (0x27, 0x27, 0x2F)
LUCES = [(0xEF, 0x44, 0x44), (0xF5, 0xB7, 0x0B), (0x22, 0xC5, 0x5E)]

def png(path, w, h, px):
    raw = b"".join(b"\x00" + bytes(px[y * w * 3:(y + 1) * w * 3]) for y in range(h))
    def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))

def dibujar(n, escala):
    # escala: fracción del lienzo que ocupa el semáforo (más chica para el ícono "maskable").
    px = bytearray(NEGRO * (n * n))
    cx = n / 2; alto = n * escala; ancho = alto * 0.42; r_caja = ancho / 2
    top = (n - alto) / 2; bot = top + alto
    rl = ancho * 0.32
    centros = [top + alto * f for f in (0.19, 0.5, 0.81)]
    ss = 3  # submuestreo para bordes suaves
    for y in range(n):
        for x in range(n):
            acc = [0, 0, 0]
            for sy in range(ss):
                for sx in range(ss):
                    fx = x + (sx + .5) / ss; fy = y + (sy + .5) / ss
                    col = NEGRO
                    # caja con esquinas redondas (cápsula)
                    dx = max(abs(fx - cx) - (ancho / 2 - r_caja), 0)
                    yy = min(max(fy, top + r_caja), bot - r_caja)
                    if abs(fx - cx) <= ancho / 2 and top <= fy <= bot and (dx * dx + (fy - yy) ** 2) <= r_caja ** 2:
                        col = GRAFITO
                    for c, luz in zip(centros, LUCES):
                        if (fx - cx) ** 2 + (fy - c) ** 2 <= rl * rl:
                            col = luz
                    acc[0] += col[0]; acc[1] += col[1]; acc[2] += col[2]
            i = (y * n + x) * 3
            px[i] = acc[0] // (ss * ss); px[i + 1] = acc[1] // (ss * ss); px[i + 2] = acc[2] // (ss * ss)
    return px

if __name__ == "__main__":
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "iconos")
    for nombre, n, esc in [("icono-192.png", 192, .78), ("icono-512.png", 512, .78), ("icono-maskable-512.png", 512, .6), ("apple-touch-icon.png", 180, .72)]:
        png(os.path.join(base, nombre), n, n, dibujar(n, esc)); print("ok", nombre)
