import fs from "fs";
import path from "path";

function checkJson(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== ".next") {
        checkJson(full);
      }
    } else if (entry.name.endsWith(".json")) {
      try {
        const content = fs.readFileSync(full, "utf8");
        JSON.parse(content);
      } catch (e) {
        console.error(`ERROR IN JSON: ${full}\n${e.message}`);
      }
    }
  }
}

checkJson(process.cwd());
console.log("JSON scan complete.");
