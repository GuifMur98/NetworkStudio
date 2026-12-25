export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const targetTitle =
        process.env.NETWORKSTUDIO_PACKAGED === "1"
          ? "NetworkStudio-Server"
          : process.env.NODE_ENV === "production"
            ? "NetworkStudio-Web"
            : "NetworkStudio-Dev";
      if (!process.title || process.title === "node" || process.title.endsWith("node.exe")) {
        process.title = targetTitle;
      }
      (globalThis as Record<string, unknown>).__nsStartedAt ??= Date.now();
    } catch {
      // Ignore if host runtime prevents updating process.title
    }
  }
}
