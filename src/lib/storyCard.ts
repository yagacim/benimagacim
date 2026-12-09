import type { Lang, TreePublic } from '../../shared/types';

export async function generateInstagramStoryCard(
  treeCanvasDataUrl: string,
  tree: TreePublic,
  shareUrl: string,
  lang: Lang,
): Promise<string> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // Warm European Heritage Pine & Alabaster Card Background
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#163427');
  bg.addColorStop(0.55, '#1d4131');
  bg.addColorStop(1, '#12261d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Double antique brass European architectural border
  ctx.strokeStyle = 'rgba(214, 174, 92, 0.55)';
  ctx.lineWidth = 3;
  roundRect(ctx, 44, 44, width - 88, height - 88, 36);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(214, 174, 92, 0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 60, 60, width - 120, height - 120, 28);
  ctx.stroke();

  // Top benimagacim brand header
  ctx.fillStyle = '#e4c375';
  ctx.font = '600 28px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦  benimagacim  ✦', width / 2, 146);

  // Tree title in Playfair Display
  ctx.fillStyle = '#faf4e8';
  ctx.font = '600 66px "Playfair Display", Georgia, serif';
  wrapText(ctx, tree.title, width / 2, 246, 880, 76, 2);

  // Load live 3D European salon snapshot into arched/rounded editorial frame
  const img = await loadImage(treeCanvasDataUrl);
  const frameX = 94;
  const frameY = 370;
  const frameW = width - 188;
  const frameH = 1040;

  ctx.save();
  roundRect(ctx, frameX, frameY, frameW, frameH, 34);
  ctx.clip();

  const imgAspect = img.width / img.height;
  const frameAspect = frameW / frameH;
  let drawW = frameW;
  let drawH = frameH;
  let drawX = frameX;
  let drawY = frameY;
  if (imgAspect > frameAspect) {
    drawH = frameH;
    drawW = frameH * imgAspect;
    drawX = frameX - (drawW - frameW) / 2;
  } else {
    drawW = frameW;
    drawH = frameW / imgAspect;
    drawY = frameY - (drawH - frameH) / 2;
  }
  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  const vig = ctx.createLinearGradient(0, frameY, 0, frameY + frameH);
  vig.addColorStop(0, 'rgba(20, 16, 12, 0.12)');
  vig.addColorStop(0.75, 'rgba(20, 16, 12, 0)');
  vig.addColorStop(1, 'rgba(18, 12, 8, 0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(frameX, frameY, frameW, frameH);
  ctx.restore();

  // Brass frame edge
  ctx.strokeStyle = 'rgba(218, 180, 102, 0.65)';
  ctx.lineWidth = 3;
  roundRect(ctx, frameX, frameY, frameW, frameH, 34);
  ctx.stroke();

  // Ivory keepsake badge
  const statText =
    lang === 'tr'
      ? `${tree.decorationCount} Süs, Hediye & Mektup`
      : `${tree.decorationCount} Ornaments, Gifts & Letters`;
  ctx.fillStyle = 'rgba(250, 244, 232, 0.92)';
  roundRect(ctx, width / 2 - 260, frameY + frameH - 88, 520, 62, 31);
  ctx.fill();
  ctx.fillStyle = '#2b211a';
  ctx.font = '600 28px "DM Sans", sans-serif';
  ctx.fillText(statText, width / 2, frameY + frameH - 48);

  // Editorial bottom invitation
  const ctaLine1 =
    lang === 'tr'
      ? 'Ağacıma bir süs, hediye kutusu'
      : 'Hang an ornament, tuck a gift,';
  const ctaLine2 =
    lang === 'tr'
      ? 'veya yeni yıl mektubu bırak.'
      : 'or leave a wax-sealed letter.';

  ctx.fillStyle = '#e5c476';
  ctx.font = 'italic 600 44px "Playfair Display", Georgia, serif';
  ctx.fillText(ctaLine1, width / 2, 1532);
  ctx.fillStyle = '#faf4e8';
  ctx.font = '500 40px "Playfair Display", Georgia, serif';
  ctx.fillText(ctaLine2, width / 2, 1594);

  // Link sticker area
  ctx.fillStyle = 'rgba(250, 244, 232, 0.08)';
  roundRect(ctx, 165, 1658, width - 330, 118, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(218, 180, 102, 0.55)';
  ctx.setLineDash([10, 9]);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#e6c576';
  ctx.font = '600 25px "DM Sans", sans-serif';
  ctx.fillText(
    lang === 'tr' ? 'LINK STICKER’INI BURAYA EKLE' : 'PLACE YOUR LINK STICKER HERE',
    width / 2,
    1708,
  );

  const cleanUrl = shareUrl.replace(/^https?:\/\//, '').slice(0, 44);
  ctx.fillStyle = 'rgba(250, 244, 232, 0.78)';
  ctx.font = '500 23px "DM Sans", sans-serif';
  ctx.fillText(cleanUrl, width / 2, 1750);

  return canvas.toDataURL('image/png');
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.split(/\s+/);
  let line = '';
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      line = words[i];
      lineCount++;
      if (lineCount >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        ctx.fillText(rest.slice(0, 28), x, y + lineCount * lineHeight);
        return;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + lineCount * lineHeight);
  }
}
