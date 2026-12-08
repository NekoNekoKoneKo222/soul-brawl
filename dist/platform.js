const memStore = new Map();
export async function loadSetting(key) {
    try {
        if (window.pillowfort?.storage) {
            return await Promise.race([
                window.pillowfort.storage.getItem(key),
                new Promise((resolve) => setTimeout(() => resolve(null), 400)),
            ]);
        }
        return window.localStorage.getItem(key);
    }
    catch {
        return memStore.get(key) ?? null;
    }
}
export async function saveSetting(key, value) {
    memStore.set(key, value);
    try {
        if (window.pillowfort?.storage) {
            await window.pillowfort.storage.setItem(key, value);
            return;
        }
        window.localStorage.setItem(key, value);
    }
    catch {
        // Fallback already stored in memStore
    }
}
