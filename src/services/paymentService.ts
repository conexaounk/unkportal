import { supabase } from '@/integrations/supabase/client';

interface ConfirmPaymentData {
  payment_method?: string;
  paid_at?: string;
  proofUrl?: string;
}

export const paymentService = {
  async confirmPayment(eventId: string, data: ConfirmPaymentData) {
    try {
      // Use the canonical `events` table. Enum payment_status accepts:
      // 'pending' | 'partial' | 'completed' | 'overdue'
      const { error } = await supabase
        .from('events')
        .update({
          payment_status: 'completed',
          payment_proof_url: data.proofUrl || null,
        })
        .eq('id', eventId);

      if (error) throw error;

      return { success: true, eventId };
    } catch (error) {
      console.error('Error confirming payment:', error);
      return { error: error instanceof Error ? error.message : 'Erro ao confirmar pagamento' };
    }
  },

  async uploadPaymentProof(file: File, eventId: string) {
    try {
      const ext = file.name.split('.').pop();
      const fileName = `payment_${eventId}_${Date.now()}.${ext}`;
      const filePath = `payment-proofs/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('payment-proofs').getPublicUrl(filePath);

      return { url: data.publicUrl };
    } catch (error) {
      console.error('Error uploading payment proof:', error);
      throw error;
    }
  },
};
