(() => {
    const STORAGE_KEY = "qrStudioHistory";
    const MAX_HISTORY_ITEMS = 100;

    function readHistory() {
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(stored) ? stored : [];
        } catch (error) {
            console.warn("QR Studio could not read local history.", error);
            return [];
        }
    }

    function writeHistory(items) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
            return true;
        } catch (error) {
            console.warn("QR Studio could not save local history.", error);
            return false;
        }
    }

    window.QRStudioHistory = {
        add(type, content) {
            const value = String(content || "").trim();
            if (!value || !["generated", "scanned"].includes(type)) return false;

            const items = readHistory();
            items.unshift({
                id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                type,
                content: value,
                createdAt: new Date().toISOString()
            });
            return writeHistory(items);
        },

        getAll: readHistory,

        remove(id) {
            return writeHistory(readHistory().filter(item => item.id !== id));
        },

        clear() {
            try {
                localStorage.removeItem(STORAGE_KEY);
                return true;
            } catch (error) {
                console.warn("QR Studio could not clear local history.", error);
                return false;
            }
        }
    };
})();
