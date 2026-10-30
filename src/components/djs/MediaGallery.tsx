import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Download, 
  Eye, 
  Trash2, 
  ImageIcon, 
  Video, 
  FileText,
  Play
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface MediaFile {
  id: string;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size?: number;
  created_at: string;
  category?: string;
}

interface MediaGalleryProps {
  mediaFiles: MediaFile[];
  isAdmin: boolean;
  onDelete?: (id: string) => void;
  onRefresh?: () => void;
}

export function MediaGallery({ mediaFiles, isAdmin, onDelete, onRefresh }: MediaGalleryProps) {
  const { toast } = useToast();
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const categorizedMedia = {
    logo: mediaFiles.filter(m => m.category === 'logo'),
    presskit: mediaFiles.filter(m => m.category === 'presskit'),
    backdrop: mediaFiles.filter(m => m.category === 'backdrop'),
    other: mediaFiles.filter(m => !m.category || m.category === 'other')
  };

  const handleDownload = async (file: MediaFile) => {
    try {
      const response = await fetch(file.file_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.file_name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: 'Download iniciado',
        description: `Baixando ${file.file_name}`,
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível baixar o arquivo.',
      });
    }
  };

  const handleDelete = async (fileId: string) => {
    if (!confirm('Tem certeza que deseja excluir este arquivo?')) return;
    
    try {
      const { error } = await supabase
        .from('media_files')
        .delete()
        .eq('id', fileId);

      if (error) throw error;

      toast({
        title: 'Sucesso',
        description: 'Arquivo excluído com sucesso.',
      });

      if (onDelete) onDelete(fileId);
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível excluir o arquivo.',
      });
    }
  };

  const isVideo = (fileName: string) => {
    return /\.(mp4|mov|avi|mkv|webm)$/i.test(fileName);
  };

  const isImage = (fileName: string) => {
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
  };

  const MediaCard = ({ file }: { file: MediaFile }) => (
    <Card key={file.id} className="overflow-hidden hover:shadow-lg transition-shadow">
      <CardContent className="p-4">
        <div className="aspect-video bg-muted rounded-lg mb-3 flex items-center justify-center overflow-hidden relative group">
          {isImage(file.file_name) ? (
            <>
              <img
                src={file.file_url}
                alt={file.file_name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-16 w-16 text-white hover:text-white hover:bg-white/20"
                  onClick={() => setSelectedImage(file.file_url)}
                >
                  <Eye className="h-8 w-8" />
                </Button>
              </div>
            </>
          ) : isVideo(file.file_name) ? (
            <>
              <video 
                src={file.file_url}
                className="w-full h-full object-cover"
                preload="metadata"
              />
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-16 w-16 text-white hover:text-white hover:bg-white/20"
                  onClick={() => setSelectedVideo(file.file_url)}
                >
                  <Play className="h-8 w-8" />
                </Button>
              </div>
            </>
          ) : (
            <FileText className="h-12 w-12 text-muted-foreground" />
          )}
        </div>

        <div className="space-y-2">
          <div className="flex gap-2">
            {isImage(file.file_name) && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setSelectedImage(file.file_url)}
              >
                <Eye className="h-4 w-4 mr-1" />
                Visualizar
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => handleDownload(file)}
            >
              <Download className="h-4 w-4 mr-1" />
              Baixar
            </Button>

            {isAdmin && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDelete(file.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4">
      <Tabs defaultValue="logo" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="logo">
            <ImageIcon className="h-4 w-4 mr-1" />
            Logo ({categorizedMedia.logo.length})
          </TabsTrigger>
          <TabsTrigger value="presskit">
            <FileText className="h-4 w-4 mr-1" />
            Presskit ({categorizedMedia.presskit.length})
          </TabsTrigger>
          <TabsTrigger value="backdrop">
            <Video className="h-4 w-4 mr-1" />
            Backdrop ({categorizedMedia.backdrop.length})
          </TabsTrigger>
          <TabsTrigger value="other">
            Outros ({categorizedMedia.other.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="logo" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categorizedMedia.logo.length === 0 ? (
              <p className="col-span-full text-center text-muted-foreground py-8">
                Nenhum logo disponível
              </p>
            ) : (
              categorizedMedia.logo.map(file => <MediaCard key={file.id} file={file} />)
            )}
          </div>
        </TabsContent>

        <TabsContent value="presskit" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categorizedMedia.presskit.length === 0 ? (
              <p className="col-span-full text-center text-muted-foreground py-8">
                Nenhum arquivo de presskit disponível
              </p>
            ) : (
              categorizedMedia.presskit.map(file => <MediaCard key={file.id} file={file} />)
            )}
          </div>
        </TabsContent>

        <TabsContent value="backdrop" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categorizedMedia.backdrop.length === 0 ? (
              <p className="col-span-full text-center text-muted-foreground py-8">
                Nenhum backdrop/vídeo disponível
              </p>
            ) : (
              categorizedMedia.backdrop.map(file => <MediaCard key={file.id} file={file} />)
            )}
          </div>
        </TabsContent>

        <TabsContent value="other" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categorizedMedia.other.length === 0 ? (
              <p className="col-span-full text-center text-muted-foreground py-8">
                Nenhum arquivo adicional disponível
              </p>
            ) : (
              categorizedMedia.other.map(file => <MediaCard key={file.id} file={file} />)
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Image Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <img
              src={selectedImage}
              alt="Preview"
              className="w-full rounded-lg max-h-[80vh] object-contain"
            />
            <Button
              variant="ghost"
              className="absolute top-4 right-4 text-white hover:text-white hover:bg-white/20"
              onClick={() => setSelectedImage(null)}
            >
              Fechar
            </Button>
          </div>
        </div>
      )}

      {/* Video Modal */}
      {selectedVideo && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedVideo(null)}
        >
          <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <video
              src={selectedVideo}
              controls
              autoPlay
              className="w-full rounded-lg"
            />
            <Button
              variant="ghost"
              className="absolute top-4 right-4 text-white hover:text-white hover:bg-white/20"
              onClick={() => setSelectedVideo(null)}
            >
              Fechar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
