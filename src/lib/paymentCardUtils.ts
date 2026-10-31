/**
 * Gera um token único para um cartão de pagamento
 * @returns token único
 */
export function generatePaymentCardToken(): string {
  return `pc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Armazena dados do cartão de pagamento para compartilhamento
 * @param token - Token único do cartão
 * @param data - Dados do cartão
 */
export function storePaymentCardData(token: string, data: {
  id: string;
  event_name: string;
  event_date: string;
  cache_value: number;
  dj_name: string;
  producer_name: string;
  producer_logo?: string;
  pix_key: string;
  pix_code: string;
  image_url?: string;
}): void {
  try {
    sessionStorage.setItem(`payment_card_${token}`, JSON.stringify(data));
    // Também salvar em localStorage como backup
    localStorage.setItem(`payment_card_${token}`, JSON.stringify(data));
  } catch (error) {
    console.error('Erro ao armazenar dados do cartão:', error);
  }
}

/**
 * Recupera dados do cartão de pagamento
 * @param token - Token único do cartão
 * @returns Dados do cartão ou null
 */
export function getPaymentCardData(token: string): any {
  try {
    let data = sessionStorage.getItem(`payment_card_${token}`);
    if (!data) {
      data = localStorage.getItem(`payment_card_${token}`);
    }
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Erro ao recuperar dados do cartão:', error);
    return null;
  }
}

/**
 * Gera a URL pública para um cartão de pagamento
 * @param token - Token único do cartão
 * @returns URL completa
 */
export function getPaymentCardUrl(token: string): string {
  return `${window.location.origin}/payment-card/${token}`;
}

/**
 * Gera a URL de compartilhamento no WhatsApp
 * @param cardUrl - URL do cartão
 * @param eventName - Nome do evento
 * @param producerName - Nome do produtor
 * @param djName - Nome do DJ
 * @param value - Valor do cachê
 * @returns URL do WhatsApp
 */
export function getWhatsAppShareUrl(
  cardUrl: string,
  eventName: string,
  producerName: string,
  djName: string,
  value: string
): string {
  const message = encodeURIComponent(
    `💳 *Cartão de Pagamento*\n\n` +
    `📅 *Evento:* ${eventName}\n` +
    `👤 *Produtor:* ${producerName}\n` +
    `🎧 *DJ:* ${djName}\n` +
    `💰 *Valor:* ${value}\n\n` +
    `🔗 Clique no link para visualizar o cartão com PIX:\n` +
    `${cardUrl}`
  );

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  return isMobile 
    ? `https://wa.me/?text=${message}`
    : `https://web.whatsapp.com/send?text=${message}`;
}
