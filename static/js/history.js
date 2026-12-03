(() => {
    const list = document.getElementById("history-list");
    const count = document.getElementById("history-count");
    const clearButton = document.getElementById("clear-history");
    const searchInput = document.getElementById("history-search");
    const filterButtons = Array.from(document.querySelectorAll(".filter-button"));

    let activeFilter = "all";

    function formatDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "Date unavailable";
        return new Intl.DateTimeFormat(undefined, {
            dateStyle: "medium",
            timeStyle: "short"
        }).format(date);
    }

    function makeButton(label, className, onClick) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `history-action ${className || ""}`.trim();
        button.textContent = label;
        button.addEventListener("click", onClick);
        return button;
    }

    async function copyContent(content, button) {
        try {
            await navigator.clipboard.writeText(content);
            const original = button.textContent;
            button.textContent = "Copied";
            window.setTimeout(() => { button.textContent = original; }, 1300);
        } catch (_error) {
            window.prompt("Copy your QR content:", content);
        }
    }

    function createEntry(item) {
        const row = document.createElement("article");
        row.className = "history-row";

        const main = document.createElement("div");
        main.className = "history-main";

        const icon = document.createElement("div");
        icon.className = `history-type-icon ${item.type === "scanned" ? "scanned" : "generated"}`;
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = item.type === "scanned" ? "⌗" : "▦";

        const textWrap = document.createElement("div");
        textWrap.className = "history-text";

        const meta = document.createElement("div");
        meta.className = "history-meta";
        const type = document.createElement("span");
        type.className = "history-type-label";
        type.textContent = item.type === "scanned" ? "Scanned" : "Generated";
        const date = document.createElement("span");
        date.textContent = formatDate(item.createdAt);
        meta.append(type, date);

        const content = document.createElement("p");
        content.textContent = item.content;
        content.title = item.content;
        textWrap.append(meta, content);
        main.append(icon, textWrap);

        const actions = document.createElement("div");
        actions.className = "history-actions";
        const copyButton = makeButton("Copy", "", () => copyContent(item.content, copyButton));
        actions.append(copyButton);

        if (item.type === "generated") {
            const recreateLink = document.createElement("a");
            recreateLink.className = "history-action";
            recreateLink.textContent = "Recreate";
            recreateLink.href = `/generator?text=${encodeURIComponent(item.content)}`;
            actions.append(recreateLink);
        }

        const deleteButton = makeButton("Remove", "delete", () => {
            window.QRStudioHistory.remove(item.id);
            render();
        });
        actions.append(deleteButton);

        row.append(main, actions);
        return row;
    }

    function render() {
        const allItems = window.QRStudioHistory ? window.QRStudioHistory.getAll() : [];
        const query = searchInput.value.trim().toLowerCase();
        const visibleItems = allItems.filter(item => {
            const matchesFilter = activeFilter === "all" || item.type === activeFilter;
            const matchesSearch = String(item.content || "").toLowerCase().includes(query);
            return matchesFilter && matchesSearch;
        });

        count.textContent = String(allItems.length);
        clearButton.disabled = allItems.length === 0;
        list.replaceChildren();

        if (visibleItems.length === 0) {
            const empty = document.createElement("div");
            empty.className = "history-empty";

            const icon = document.createElement("div");
            icon.className = "empty-history-icon";
            icon.textContent = allItems.length === 0 ? "↺" : "⌕";

            const heading = document.createElement("strong");
            const description = document.createElement("span");
            if (allItems.length === 0) {
                heading.textContent = "No activity yet";
                description.textContent = "Generated and scanned QR codes will show up here.";
                const action = document.createElement("a");
                action.className = "button button-primary";
                action.href = "/generator";
                action.innerHTML = 'Create your first QR <span aria-hidden="true">↗</span>';
                empty.append(icon, heading, description, action);
            } else {
                heading.textContent = "No matching activity";
                description.textContent = "Try another search or choose a different filter.";
                empty.append(icon, heading, description);
            }
            list.append(empty);
            return;
        }

        visibleItems.forEach(item => list.append(createEntry(item)));
    }

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            activeFilter = button.dataset.filter;
            filterButtons.forEach(item => {
                const selected = item === button;
                item.classList.toggle("active", selected);
                item.setAttribute("aria-pressed", String(selected));
            });
            render();
        });
    });

    searchInput.addEventListener("input", render);

    clearButton.addEventListener("click", () => {
        const items = window.QRStudioHistory.getAll();
        if (!items.length) return;
        if (!window.confirm("Clear all generated and scanned QR history from this browser?")) return;
        window.QRStudioHistory.clear();
        render();
    });

    render();
})();
