(() => {
    const form = document.getElementById("generate-form");
    const input = document.getElementById("qr-data");
    const count = document.getElementById("char-count");
    const button = document.getElementById("generate-button");
    const image = document.getElementById("qr-image");
    const placeholder = document.getElementById("preview-placeholder");
    const download = document.getElementById("download-link");
    const status = document.getElementById("qr-status");
    const substatus = document.getElementById("qr-substatus");
    const errorBox = document.getElementById("generate-error");

    let currentObjectUrl = null;

    function updateCount() {
        count.textContent = `${input.value.length.toLocaleString()} / 3,000 characters`;
    }

    function showError(message) {
        errorBox.textContent = message;
        errorBox.hidden = false;
    }

    function clearError() {
        errorBox.textContent = "";
        errorBox.hidden = true;
    }

    const params = new URLSearchParams(window.location.search);
    const previousContent = params.get("text");
    if (previousContent) input.value = previousContent;
    updateCount();

    input.addEventListener("input", updateCount);

    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearError();

        const content = input.value.trim();
        if (!content) {
            showError("Please enter text or a URL before generating a QR code.");
            input.focus();
            return;
        }

        button.disabled = true;
        button.textContent = "Generating...";
        status.textContent = "Creating your code";
        substatus.textContent = "This should only take a moment.";

        try {
            const response = await fetch(form.dataset.endpoint, {
                method: "POST",
                body: new FormData(form)
            });

            if (!response.ok) {
                let message = "Could not generate the QR code.";
                try {
                    const result = await response.json();
                    message = result.error || message;
                } catch (_error) {
                    // Keep the fallback message when the response isn't JSON.
                }
                throw new Error(message);
            }

            const blob = await response.blob();
            if (!blob.type.includes("image")) throw new Error("The server returned an invalid QR image.");

            if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
            currentObjectUrl = URL.createObjectURL(blob);
            image.src = currentObjectUrl;
            image.hidden = false;
            placeholder.hidden = true;
            download.href = currentObjectUrl;
            download.classList.remove("is-disabled");
            download.setAttribute("aria-disabled", "false");
            status.textContent = "Your QR code is ready";
            substatus.textContent = "Generated successfully · PNG format";

            if (window.QRStudioHistory) {
                const saved = window.QRStudioHistory.add("generated", content);
                if (!saved) substatus.textContent = "Generated successfully · History could not be saved";
            }
        } catch (error) {
            status.textContent = "Generation unsuccessful";
            substatus.textContent = "Check your content and try again.";
            showError(error.message || "Something went wrong. Please try again.");
        } finally {
            button.disabled = false;
            button.innerHTML = 'Generate QR code <span aria-hidden="true">↗</span>';
        }
    });

    window.addEventListener("pagehide", () => {
        if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    });
})();
