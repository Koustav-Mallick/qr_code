(() => {
    const fileInput = document.getElementById("qr-file");
    const dropZone = document.getElementById("drop-zone");
    const browseButton = document.getElementById("browse-btn");
    const message = document.getElementById("scan-message");
    const emptyState = document.getElementById("scan-empty");
    const decodedPanel = document.getElementById("decoded");
    const decodedText = document.getElementById("decoded-text");
    const copyButton = document.getElementById("copy-btn");
    const cameraButton = document.getElementById("camera-btn");
    const cameraWrap = document.getElementById("camera-wrap");
    const video = document.getElementById("camera-video");
    const stopButton = document.getElementById("stop-camera");

    let stream = null;
    let scanInterval = null;
    let frameRequestActive = false;

    function setMessage(text, state = "") {
        message.textContent = text;
        message.classList.remove("error", "success");
        if (state) message.classList.add(state);
    }

    function showResult(text) {
        emptyState.hidden = true;
        decodedPanel.hidden = false;
        decodedText.value = text;
        setMessage("QR content decoded successfully.", "success");

        if (window.QRStudioHistory) {
            window.QRStudioHistory.add("scanned", text);
        }
    }

    async function scanFile(file) {
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setMessage("Please choose a supported image file.", "error");
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setMessage("That image is too large. The maximum size is 10 MB.", "error");
            return;
        }

        const data = new FormData();
        data.append("image", file);
        setMessage("Scanning image... Please wait.");

        try {
            const response = await fetch("/scan-upload", { method: "POST", body: data });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not scan this image.");
            showResult(result.result);
        } catch (error) {
            setMessage(error.message || "Could not scan this image.", "error");
        } finally {
            fileInput.value = "";
        }
    }

    browseButton.addEventListener("click", event => {
        event.stopPropagation();
        fileInput.click();
    });

    dropZone.addEventListener("click", event => {
        if (event.target !== browseButton) fileInput.click();
    });

    dropZone.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            fileInput.click();
        }
    });

    ["dragenter", "dragover"].forEach(eventName => {
        dropZone.addEventListener(eventName, event => {
            event.preventDefault();
            dropZone.classList.add("dragover");
        });
    });

    ["dragleave", "drop"].forEach(eventName => {
        dropZone.addEventListener(eventName, event => {
            event.preventDefault();
            dropZone.classList.remove("dragover");
        });
    });

    dropZone.addEventListener("drop", event => {
        const file = event.dataTransfer.files[0];
        if (file) scanFile(file);
    });

    fileInput.addEventListener("change", () => {
        if (fileInput.files[0]) scanFile(fileInput.files[0]);
    });

    async function startCamera() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setMessage("Camera access is unavailable in this browser. Use localhost or HTTPS.", "error");
            return;
        }

        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: "environment" } },
                audio: false
            });
            video.srcObject = stream;
            cameraWrap.hidden = false;
            cameraButton.hidden = true;
            setMessage("Camera active. Point it at a QR code.");

            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d", { willReadFrequently: true });

            scanInterval = window.setInterval(async () => {
                if (frameRequestActive || !video.videoWidth || video.readyState < 2) return;
                frameRequestActive = true;

                try {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    context.drawImage(video, 0, 0, canvas.width, canvas.height);
                    const response = await fetch("/scan-frame", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ frame: canvas.toDataURL("image/jpeg", 0.75) })
                    });
                    const result = await response.json();
                    if (response.ok && result.result) {
                        showResult(result.result);
                        stopCamera();
                    }
                } catch (_error) {
                    // A dropped camera frame should not stop the live scanner.
                } finally {
                    frameRequestActive = false;
                }
            }, 700);
        } catch (error) {
            const reason = error && error.name === "NotAllowedError"
                ? "Camera permission was denied. Allow access in your browser settings."
                : "Camera access failed. Try localhost or HTTPS and check your camera.";
            setMessage(reason, "error");
            stopCamera();
        }
    }

    function stopCamera() {
        if (scanInterval) window.clearInterval(scanInterval);
        scanInterval = null;
        frameRequestActive = false;

        if (stream) stream.getTracks().forEach(track => track.stop());
        stream = null;
        video.srcObject = null;
        cameraWrap.hidden = true;
        cameraButton.hidden = false;
    }

    cameraButton.addEventListener("click", startCamera);
    stopButton.addEventListener("click", () => {
        stopCamera();
        setMessage("Camera stopped. You can upload an image or start again.");
    });

    copyButton.addEventListener("click", async () => {
        const content = decodedText.value;
        if (!content) return;

        try {
            await navigator.clipboard.writeText(content);
            copyButton.innerHTML = 'Copied <span aria-hidden="true">✓</span>';
            window.setTimeout(() => {
                copyButton.innerHTML = 'Copy content <span aria-hidden="true">▣</span>';
            }, 1600);
        } catch (_error) {
            setMessage("Clipboard access is unavailable. Select the text and copy it manually.", "error");
        }
    });

    window.addEventListener("pagehide", stopCamera);
})();
