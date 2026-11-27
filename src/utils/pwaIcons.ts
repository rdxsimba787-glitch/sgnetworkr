export interface GeneratedPwaIcons {
  icon192DataUrl: string;
  icon512DataUrl: string;
  iconMaskableDataUrl: string;
  appleIconDataUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image for app icon'));
    img.src = src;
  });
}

function renderSizedPng(img: HTMLImageElement, size: number, paddingRatio: number, bgColor: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  if (paddingRatio > 0) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.clearRect(0, 0, size, size);
  }

  const pad = Math.round(size * paddingRatio);
  const target = size - pad * 2;
  const scale = Math.max(target / img.width, target / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const dx = pad + (target - drawW) / 2;
  const dy = pad + (target - drawH) / 2;

  ctx.save();
  if (paddingRatio === 0) {
    const r = Math.round(size * 0.18);
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(size - r, 0);
    ctx.quadraticCurveTo(size, 0, size, r);
    ctx.lineTo(size, size - r);
    ctx.quadraticCurveTo(size, size, size - r, size);
    ctx.lineTo(r, size);
    ctx.quadraticCurveTo(0, size, 0, size - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.clip();
  }
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export async function generatePwaIconVariants(
  sourceDataUrl: string,
  bgColor = '#120406',
): Promise<GeneratedPwaIcons> {
  const img = await loadImage(sourceDataUrl);
  return {
    icon192DataUrl: renderSizedPng(img, 192, 0, bgColor),
    icon512DataUrl: renderSizedPng(img, 512, 0, bgColor),
    iconMaskableDataUrl: renderSizedPng(img, 512, 0.14, bgColor),
    appleIconDataUrl: renderSizedPng(img, 180, 0, bgColor),
  };
}
