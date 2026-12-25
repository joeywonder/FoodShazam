import sharp from "sharp";

/** Draws a plate of orange rice and plantain, with a GPS tag like a phone's. */
export async function makePhoto(): Promise<Buffer> {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (colors: string[]) => colors[Math.floor(random() * colors.length)];
  const inDisc = (radius: number) => {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * radius;
    return [600 + Math.cos(angle) * distance, 600 + Math.sin(angle) * distance];
  };
  let shapes = "";
  for (let i = 0; i < 5200; i++) {
    const [x, y] = inDisc(430);
    shapes += `<ellipse cx="${x}" cy="${y}" rx="17" ry="5.5" transform="rotate(${random() * 180} ${x} ${y})" fill="${pick(["#d9541e", "#e8702a", "#c8431a", "#f08a3c", "#b83a16"])}"/>`;
  }
  for (let i = 0; i < 60; i++) {
    const [x, y] = inDisc(400);
    shapes += `<circle cx="${x}" cy="${y}" r="10" fill="${pick(["#4d8b31", "#6aa543"])}"/>`;
  }
  for (let i = 0; i < 8; i++) {
    const x = 330 + i * 62;
    const y = 860 - Math.sin((i / 7) * Math.PI) * -70;
    shapes += `<ellipse cx="${x}" cy="${y}" rx="62" ry="40" transform="rotate(-28 ${x} ${y})" fill="#f2b632" stroke="#a65a12" stroke-width="9"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><rect width="1200" height="1200" fill="#5a3322"/><circle cx="600" cy="600" r="540" fill="#fbf7ef"/><circle cx="600" cy="600" r="455" fill="#c8431a"/>${shapes}</svg>`;
  return sharp(Buffer.from(svg))
    .jpeg({ quality: 88 })
    .withExif({
      IFD0: { Make: "TestPhone" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "5/1 36/1 0/1" },
    })
    .toBuffer();
}
