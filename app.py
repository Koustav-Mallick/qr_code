from base64 import b64decode
from binascii import Error as B64DecodeError
from io import BytesIO

import cv2
import numpy as np
import qrcode
from qrcode.exceptions import DataOverflowError
from flask import Flask, jsonify, render_template, request, send_file

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10 MB upload limit


def render_page(template_name, active_page):
    """Render a page with the shared navigation state."""
    return render_template(template_name, active_page=active_page)


@app.get("/")
def home():
    return render_page("index.html", "home")


@app.get("/generator")
def generator():
    return render_page("generator.html", "generator")


@app.get("/scanner")
def scanner():
    return render_page("scanner.html", "scanner")


@app.get("/history")
def history():
    return render_page("history.html", "history")


@app.post("/generate")
def generate_qr():
    data = (request.form.get("data") or "").strip()
    if not data:
        return jsonify(error="Please enter text or a URL."), 400

    if len(data) > 3000:
        return jsonify(error="Please keep your QR content below 3,000 characters."), 400

    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4,
    )
    try:
        qr.add_data(data)
        qr.make(fit=True)
        image = qr.make_image(fill_color="#17211f", back_color="white").convert("RGB")
    except DataOverflowError:
        return jsonify(error="This content is too long to fit in a QR code. Try a shorter link or message."), 400

    output = BytesIO()
    image.save(output, format="PNG")
    output.seek(0)
    return send_file(
        output,
        mimetype="image/png",
        as_attachment=False,
        download_name="qr-studio-code.png",
    )


def decode_image(image):
    """Decode a QR code from an OpenCV BGR image."""
    if image is None or image.size == 0:
        return ""

    detector = cv2.QRCodeDetector()
    value, _points, _straight_qrcode = detector.detectAndDecode(image)
    return value or ""


@app.post("/scan-upload")
def scan_upload():
    uploaded = request.files.get("image")
    if not uploaded or not uploaded.filename:
        return jsonify(error="Choose an image first."), 400

    raw = np.frombuffer(uploaded.read(), np.uint8)
    image = cv2.imdecode(raw, cv2.IMREAD_COLOR)
    if image is None:
        return jsonify(error="The uploaded file is not a supported image."), 400

    result = decode_image(image)
    if not result:
        return jsonify(error="No readable QR code was found. Try a clearer image."), 404

    return jsonify(result=result)


@app.post("/scan-frame")
def scan_frame():
    payload = request.get_json(silent=True) or {}
    frame_data = payload.get("frame", "")
    if not isinstance(frame_data, str) or not frame_data:
        return jsonify(error="No camera frame was received."), 400

    if "," in frame_data:
        frame_data = frame_data.split(",", 1)[1]

    try:
        raw = b64decode(frame_data, validate=True)
        image = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
    except (B64DecodeError, ValueError):
        return jsonify(error="Could not process the camera frame."), 400

    if image is None:
        return jsonify(error="Could not read the camera frame."), 400

    result = decode_image(image)
    return jsonify(result=result) if result else jsonify(result="")


@app.errorhandler(413)
def too_large(_error):
    return jsonify(error="Image is too large. Maximum size is 10 MB."), 413


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8010, debug=True)
