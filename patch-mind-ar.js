const fs = require('fs');
const path = require('path');

const filesToPatch = [
  path.join(__dirname, 'node_modules', 'mind-ar', 'dist', 'mindar-image-three.prod.js'),
  path.join(__dirname, 'node_modules', 'mind-ar', 'dist', 'mindar-face-three.prod.js')
];

for (const filePath of filesToPatch) {
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    content = content.replace(/sRGBEncoding/g, 'SRGBColorSpace');
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Patched ${path.basename(filePath)} for three.js compatibility`);
  }
}
