const fs = require("fs");
const path = require("path");

const scriptsDir = path.join(__dirname, "demo");
const files = fs.readdirSync(scriptsDir).filter((f) => f.endsWith(".js"));

console.log("🔧 Fixing import paths in scripts/demo/\n");

files.forEach((file) => {
  const filePath = path.join(scriptsDir, file);
  let content = fs.readFileSync(filePath, "utf8");

  // Fix model imports
  content = content.replace(
    /require\(["']\.\/models\//g,
    'require("../../models/'
  );

  // Fix service imports (if any)
  content = content.replace(
    /require\(["']\.\/services\//g,
    'require("../../services/'
  );

  // Fix xrplClient import
  content = content.replace(
    /require\(["']\.\/xrplClient["']\)/g,
    'require("../../xrplClient")'
  );

  fs.writeFileSync(filePath, content);
  console.log("✅", file);
});

console.log("\n✅ All paths fixed!\n");
