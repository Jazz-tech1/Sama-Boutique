const sharp = require("sharp");

async function main() {
  const input = "public/logo-icon-transparent.png";
  const output = "public/logo-icon-black.png";

  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    data[i] = 0;
    data[i + 1] = 0;
    data[i + 2] = 0;
  }

  await sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4
    }
  }).png().toFile(output);

  console.log("Logo noir créé avec succès !");
}

main().catch(console.error);
