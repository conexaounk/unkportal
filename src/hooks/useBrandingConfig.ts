// @ts-nocheck
import { useState, useCallback } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { toast } from 'sonner'

export interface BrandColor {
  name: string
  color: string
  usage: string
}

export interface BrandingConfig {
  id?: string
  dj_id: string
  brand_colors: BrandColor[]
  communication_traits: string
  personality_traits: string
  core_values: string
  mission: string
  logo_url?: string
  created_at?: string
  updated_at?: string
}

export const useBrandingConfig = (id: string) => {
  const [brandingConfig, setBrandingConfig] = useState<BrandingConfig | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // 🔎 LOAD POR DJ
  const loadConfig = useCallback(async (djId: string) => {
    if (!djId) return

    try {
      setLoading(true)

      const { data, error } = await supabase
        .from('branding_config')
        .select('*')
        .eq('dj_id', djId) // ✅ CORRETO
        .maybeSingle()

      if (error) throw error

      if (data) {
        setBrandingConfig({
          id: data.id,
          dj_id: data.dj_id,
          brand_colors: Array.isArray(data.brand_colors)
            ? (data.brand_colors as unknown as BrandColor[])
            : [],
          communication_traits: data.communication_traits || '',
          personality_traits: data.personality_traits || '',
          core_values: data.core_values || '',
          mission: data.mission || '',
          logo_url: data.logo_url || '',
          created_at: data.created_at || undefined,
          updated_at: data.updated_at || undefined,
        })
      } else {
        // 🆕 DEFAULT PARA NOVO DJ
        setBrandingConfig({
          dj_id: djId,
          brand_colors: [
            { name: 'Primária', color: '#3B82F6', usage: 'Logo e elementos principais' },
            { name: 'Secundária', color: '#8B5CF6', usage: 'Destaques e acentos' }
          ],
          communication_traits: '',
          personality_traits: '',
          core_values: '',
          mission: '',
          logo_url: ''
        })
      }
    } catch (error) {
      console.error('Error loading branding config:', error)
      toast.error('Erro ao carregar branding')
    } finally {
      setLoading(false)
    }
  }, [])

  // 💾 SAVE POR DJ
  const saveConfig = useCallback(async (config: BrandingConfig, adminId: string) => {
    if (!config.dj_id) return

    try {
      setSaving(true)

      const payload = {
        dj_id: config.dj_id,               // ✅ DJ correto
        created_by: adminId,              // ✅ quem salvou (admin)
        brand_colors: config.brand_colors,
        communication_traits: config.communication_traits,
        personality_traits: config.personality_traits,
        core_values: config.core_values,
        mission: config.mission,
        logo_url: config.logo_url,
        primary_color: config.brand_colors?.[0]?.color || '#000000',
      }

      if (config.id) {
        const { error } = await supabase
          .from('branding_config')
          .update(payload)
          .eq('id', config.id)

        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('branding_config')
          .insert(payload)
          .select('id')
          .single()

        if (error) throw error

        if (data) {
          config.id = data.id
        }
      }

      setBrandingConfig(config)
      toast.success('Branding salvo com sucesso!')
      return true

    } catch (error) {
      console.error('Error saving branding config:', error)
      toast.error('Erro ao salvar branding')
      return false
    } finally {
      setSaving(false)
    }
  }, [])

  // ✏️ UPDATE GENÉRICO
  const updateField = useCallback((field: keyof BrandingConfig, value: any) => {
    setBrandingConfig(prev => {
      if (!prev) return null
      return { ...prev, [field]: value }
    })
  }, [])

  // 🎨 UPDATE DE CORES
  const updateBrandColor = useCallback((index: number, field: keyof BrandColor, value: string) => {
    setBrandingConfig(prev => {
      if (!prev) return null
      const colors = [...prev.brand_colors]
      colors[index] = { ...colors[index], [field]: value }
      return { ...prev, brand_colors: colors }
    })
  }, [])

  return {
    brandingConfig,
    loading,
    saving,
    loadConfig,
    saveConfig,
    updateField,
    updateBrandColor
  }
}
