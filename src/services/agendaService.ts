// @ts-nocheck
import { supabase } from '@/integrations/supabase/client';
import { AgendaItem } from '@/types/agenda';

export const agendaService = {
  normalizePersonalDjId(item: Partial<AgendaItem>): Partial<AgendaItem> {
    return item.dj_id === 'personal'
      ? { ...item, dj_id: null }
      : item;
  },

  async getAgendaItems(djId?: string, category?: string): Promise<AgendaItem[]> {
    try {
      let query = supabase
        .from('agenda_items')
        .select('*')
        .order('date', { ascending: true });

      if (djId && djId !== 'personal') {
        query = query.eq('dj_id', djId);
      } else if (djId === 'personal') {
        query = query.is('dj_id', null);
      }

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Erro ao buscar agenda items:', error);
        throw error;
      }
      return (data || []) as AgendaItem[];
    } catch (error) {
      console.error('Erro no agendaService.getAgendaItems:', error);
      throw error;
    }
  },

  async createAgendaItem(item: Partial<AgendaItem>): Promise<AgendaItem> {
    try {
      const payload = agendaService.normalizePersonalDjId(item);
      const { data, error } = await supabase
        .from('agenda_items')
        .insert([payload])
        .select()
        .single();

      if (error) {
        console.error('Erro ao criar agenda item:', error);
        throw error;
      }
      return data as AgendaItem;
    } catch (error) {
      console.error('Erro no agendaService.createAgendaItem:', error);
      throw error;
    }
  },

  async updateAgendaItem(id: string, updates: Partial<AgendaItem>): Promise<AgendaItem> {
    try {
      const payload = agendaService.normalizePersonalDjId(updates);
      const { data, error } = await supabase
        .from('agenda_items')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Erro ao atualizar agenda item:', error);
        throw error;
      }
      return data as AgendaItem;
    } catch (error) {
      console.error('Erro no agendaService.updateAgendaItem:', error);
      throw error;
    }
  },

  async deleteAgendaItem(id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('agenda_items')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Erro ao deletar agenda item:', error);
        throw error;
      }
    } catch (error) {
      console.error('Erro no agendaService.deleteAgendaItem:', error);
      throw error;
    }
  },

};
