#!/usr/bin/env python3
"""
Generate QR Code for Expo Development Server
"""
import sys

try:
    import qrcode
except ImportError:
    print("Installing qrcode library...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "qrcode[pil]"])
    import qrcode

def generate_qr(url):
    """Generate and display QR code for the given URL"""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)

    # Print QR code to terminal
    qr.print_ascii(invert=True)

    # Also save as image
    img = qr.make_image(fill_color="black", back_color="white")
    img_path = "expo_qr_code.png"
    img.save(img_path)
    print(f"\n✓ QR code saved to: {img_path}")
    print(f"✓ Scan this QR code with Expo Go app")
    print(f"✓ URL: {url}")

if __name__ == "__main__":
    # Expo connection URL
    expo_url = "exp://192.168.68.66:8081"

    print(f"Generating QR code for: {expo_url}\n")
    generate_qr(expo_url)
