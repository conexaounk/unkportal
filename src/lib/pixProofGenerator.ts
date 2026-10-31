/**
 * Generates a visual PIX payment proof image with event and payment information
 * Returns a Blob that can be uploaded to storage or sent as an image
 */

interface PixProofData {
  eventName: string;
  eventDate: string;
  eventLocation: string;
  djName: string;
  amount: number;
  producerName?: string;
  pixKey?: string;
  timestamp?: string;
}

export async function generatePixProofImage(data: PixProofData): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas 2D context');
      }

      // Canvas dimensions - larger for better quality
      const width = 1200;
      const height = 1400;
      canvas.width = width;
      canvas.height = height;

      // Modern gradient background
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#0f172a'); // slate-900
      gradient.addColorStop(0.5, '#1e293b'); // slate-800
      gradient.addColorStop(1, '#334155'); // slate-700
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Decorative top accent
      const accentGradient = ctx.createLinearGradient(0, 0, width, 0);
      accentGradient.addColorStop(0, '#22c55e'); // green-500
      accentGradient.addColorStop(0.5, '#10b981'); // emerald-500
      accentGradient.addColorStop(1, '#14b8a6'); // teal-500
      ctx.fillStyle = accentGradient;
      ctx.fillRect(0, 0, width, 12);

      // Main card container
      const cardMargin = 50;
      const cardY = 80;
      const cardWidth = width - (cardMargin * 2);
      const cardHeight = height - 160;
      
      // Card shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(cardMargin + 5, cardY + 5, cardWidth, cardHeight);
      
      // Card background with subtle gradient
      const cardGradient = ctx.createLinearGradient(0, cardY, 0, cardY + cardHeight);
      cardGradient.addColorStop(0, '#ffffff');
      cardGradient.addColorStop(1, '#f8fafc');
      ctx.fillStyle = cardGradient;
      ctx.fillRect(cardMargin, cardY, cardWidth, cardHeight);

      // Card border
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.strokeRect(cardMargin, cardY, cardWidth, cardHeight);

      let yPos = cardY + 60;
      const leftMargin = cardMargin + 60;
      const contentWidth = cardWidth - 120;

      // Header - Success Icon + Title
      ctx.font = 'bold 48px "Segoe UI", "Helvetica Neue", sans-serif';
      ctx.fillStyle = '#10b981'; // green-500
      ctx.textAlign = 'center';
      ctx.fillText('✓', width / 2, yPos);
      
      yPos += 60;
      
      ctx.font = 'bold 42px "Segoe UI", sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText('COMPROVANTE DE PAGAMENTO PIX', width / 2, yPos);
      
      yPos += 50;

      // Separator line
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftMargin, yPos);
      ctx.lineTo(leftMargin + contentWidth, yPos);
      ctx.stroke();
      
      yPos += 60;

      // Amount Section - Highlighted
      const amountBoxY = yPos - 20;
      const amountBoxHeight = 140;
      
      const amountGradient = ctx.createLinearGradient(0, amountBoxY, 0, amountBoxY + amountBoxHeight);
      amountGradient.addColorStop(0, '#dcfce7'); // green-100
      amountGradient.addColorStop(1, '#bbf7d0'); // green-200
      ctx.fillStyle = amountGradient;
      ctx.fillRect(leftMargin, amountBoxY, contentWidth, amountBoxHeight);
      
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.strokeRect(leftMargin, amountBoxY, contentWidth, amountBoxHeight);

      ctx.font = 'bold 24px "Segoe UI", sans-serif';
      ctx.fillStyle = '#166534'; // green-800
      ctx.textAlign = 'center';
      ctx.fillText('VALOR PAGO', width / 2, yPos);
      
      yPos += 55;
      
      const amountText = `R$ ${data.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      ctx.font = 'black 64px "Segoe UI", sans-serif';
      ctx.fillStyle = '#15803d'; // green-700
      ctx.fillText(amountText, width / 2, yPos);

      yPos += 100;

      // Event Information Section
      ctx.textAlign = 'left';
      ctx.font = 'bold 22px "Segoe UI", sans-serif';
      ctx.fillStyle = '#475569'; // slate-600
      ctx.fillText('DETALHES DO EVENTO', leftMargin, yPos);
      
      yPos += 45;

      // Event details in a clean grid
      const drawInfoRow = (label: string, value: string, currentY: number) => {
        // Label
        ctx.font = 'bold 16px "Segoe UI", sans-serif';
        ctx.fillStyle = '#64748b'; // slate-500
        ctx.fillText(label, leftMargin, currentY);
        
        // Value
        ctx.font = '600 18px "Segoe UI", sans-serif';
        ctx.fillStyle = '#1e293b'; // slate-800
        ctx.fillText(value, leftMargin, currentY + 28);
        
        // Separator line
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftMargin, currentY + 50);
        ctx.lineTo(leftMargin + contentWidth, currentY + 50);
        ctx.stroke();
        
        return currentY + 75;
      };

      yPos = drawInfoRow('Evento', data.eventName, yPos);
      yPos = drawInfoRow('Data do Evento', data.eventDate, yPos);
      yPos = drawInfoRow('Local', data.eventLocation, yPos);
      yPos = drawInfoRow('DJ/Artista', data.djName, yPos);
      if (data.producerName) {
        yPos = drawInfoRow('Produtor/Pagador', data.producerName, yPos);
      }

      yPos += 20;

      // Footer - Timestamp and PIX info
      const footerY = cardY + cardHeight - 100;
      
      ctx.fillStyle = '#f1f5f9'; // slate-100
      ctx.fillRect(leftMargin, footerY, contentWidth, 80);
      
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(leftMargin, footerY, contentWidth, 80);

      ctx.font = '14px "Segoe UI", sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      const timestamp = data.timestamp || new Date().toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      ctx.fillText(`Comprovante gerado em ${timestamp}`, width / 2, footerY + 30);
      
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.fillStyle = '#10b981';
      ctx.fillText('✓ Pagamento via PIX confirmado', width / 2, footerY + 55);

      // Convert canvas to blob
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to convert canvas to blob'));
        }
      }, 'image/png', 0.95);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Download PIX proof image directly to user's device
 */
export async function downloadPixProof(data: PixProofData): Promise<void> {
  try {
    const blob = await generatePixProofImage(data);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `comprovante-pix-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Erro ao gerar comprovante:', error);
    throw error;
  }
}
