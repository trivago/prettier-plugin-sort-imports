export async function createYukuParsers() {
    try {
        const yukuPlugin = await import('@prettier/plugin-yuku');
        const { parsers } = (yukuPlugin.default || yukuPlugin) as any;
        return { parsers };
    } catch {
        return {};
    }
}
