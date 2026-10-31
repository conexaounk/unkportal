/**
 * Video compression utilities using native browser APIs
 * Falls back to chunked upload or error message if compression not possible
 */

const MAX_OUTPUT_SIZE_MB = 50; // Target max size in MB (Supabase limit)
const TARGET_WIDTH = 1280; // 720p width
const TARGET_HEIGHT = 720;
const TARGET_BITRATE = 1500000; // 1.5 Mbps

export interface CompressionProgress {
  stage: 'loading' | 'compressing' | 'finalizing' | 'complete' | 'error';
  progress: number;
  message: string;
}

export type ProgressCallback = (progress: CompressionProgress) => void;

/**
 * Compress video using native MediaRecorder API
 * This works in most browsers without external dependencies
 */
export const compressVideo = async (
  file: File,
  onProgress?: ProgressCallback
): Promise<File> => {
  const fileSizeMB = file.size / (1024 * 1024);
  
  // If file is already under limit, no compression needed
  if (fileSizeMB <= MAX_OUTPUT_SIZE_MB) {
    onProgress?.({ stage: 'complete', progress: 100, message: 'Vídeo já está otimizado!' });
    return file;
  }

  // Check if browser supports necessary APIs
  if (!window.MediaRecorder || !('VideoEncoder' in window)) {
    onProgress?.({ 
      stage: 'error', 
      progress: 0, 
      message: 'Seu navegador não suporta compressão. Use Chrome ou Edge.' 
    });
    throw new Error('Browser does not support video compression');
  }

  try {
    onProgress?.({ stage: 'loading', progress: 5, message: 'Preparando vídeo para compressão...' });

    // Create video element to load the file
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    
    const videoUrl = URL.createObjectURL(file);
    video.src = videoUrl;
    
    // Wait for video metadata
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Não foi possível carregar o vídeo'));
      setTimeout(() => reject(new Error('Timeout ao carregar vídeo')), 30000);
    });

    const duration = video.duration;
    const originalWidth = video.videoWidth;
    const originalHeight = video.videoHeight;

    // Calculate new dimensions maintaining aspect ratio
    let newWidth = originalWidth;
    let newHeight = originalHeight;
    
    if (originalWidth > TARGET_WIDTH || originalHeight > TARGET_HEIGHT) {
      const aspectRatio = originalWidth / originalHeight;
      if (aspectRatio > TARGET_WIDTH / TARGET_HEIGHT) {
        newWidth = TARGET_WIDTH;
        newHeight = Math.round(TARGET_WIDTH / aspectRatio);
      } else {
        newHeight = TARGET_HEIGHT;
        newWidth = Math.round(TARGET_HEIGHT * aspectRatio);
      }
    }

    // Make dimensions even (required for most codecs)
    newWidth = Math.floor(newWidth / 2) * 2;
    newHeight = Math.floor(newHeight / 2) * 2;

    onProgress?.({ stage: 'compressing', progress: 10, message: `Redimensionando para ${newWidth}x${newHeight}...` });

    // Create canvas for drawing video frames
    const canvas = document.createElement('canvas');
    canvas.width = newWidth;
    canvas.height = newHeight;
    const ctx = canvas.getContext('2d')!;

    // Calculate target bitrate based on desired output size
    const targetBitsPerSecond = Math.min(
      TARGET_BITRATE,
      Math.floor((MAX_OUTPUT_SIZE_MB * 8 * 1024 * 1024) / duration)
    );

    // Create media stream from canvas
    const stream = canvas.captureStream(30);
    
    // Add audio track if video has audio
    try {
      const audioContext = new AudioContext();
      const source = audioContext.createMediaElementSource(video);
      const destination = audioContext.createMediaStreamDestination();
      source.connect(destination);
      source.connect(audioContext.destination);
      
      destination.stream.getAudioTracks().forEach(track => {
        stream.addTrack(track);
      });
    } catch (e) {
      console.log('No audio track or audio extraction failed:', e);
    }

    // Setup MediaRecorder
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') 
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';

    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: targetBitsPerSecond,
    });

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const recordingPromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        resolve(blob);
      };
      recorder.onerror = () => reject(new Error('Recording failed'));
    });

    // Start recording
    recorder.start(1000);

    // Play and draw video frames to canvas
    video.currentTime = 0;
    await video.play();

    onProgress?.({ stage: 'compressing', progress: 15, message: 'Comprimindo vídeo...' });

    // Process video frames
    const processFrame = () => {
      if (video.currentTime >= duration || video.ended) {
        recorder.stop();
        video.pause();
        URL.revokeObjectURL(videoUrl);
        return;
      }

      ctx.drawImage(video, 0, 0, newWidth, newHeight);
      
      const progress = Math.round(15 + (video.currentTime / duration) * 75);
      onProgress?.({ 
        stage: 'compressing', 
        progress, 
        message: `Comprimindo... ${Math.round((video.currentTime / duration) * 100)}%` 
      });

      requestAnimationFrame(processFrame);
    };

    requestAnimationFrame(processFrame);

    // Wait for recording to complete
    const compressedBlob = await recordingPromise;

    onProgress?.({ stage: 'finalizing', progress: 92, message: 'Finalizando...' });

    // Convert to File
    const extension = mimeType.includes('webm') ? 'webm' : 'mp4';
    const compressedFile = new File(
      [compressedBlob], 
      file.name.replace(/\.[^.]+$/, `.${extension}`), 
      { type: mimeType, lastModified: Date.now() }
    );

    const newSizeMB = compressedFile.size / (1024 * 1024);
    
    // Check if compression was successful
    if (newSizeMB > MAX_OUTPUT_SIZE_MB) {
      throw new Error(`Vídeo ainda muito grande após compressão (${newSizeMB.toFixed(1)}MB)`);
    }

    onProgress?.({ 
      stage: 'complete', 
      progress: 100, 
      message: `Comprimido: ${fileSizeMB.toFixed(1)}MB → ${newSizeMB.toFixed(1)}MB` 
    });

    return compressedFile;

  } catch (error) {
    console.error('Video compression failed:', error);
    onProgress?.({ 
      stage: 'error', 
      progress: 0, 
      message: error instanceof Error ? error.message : 'Erro na compressão' 
    });
    throw error;
  }
};

export const needsCompression = (file: File): boolean => {
  return file.type.startsWith('video/') && file.size > MAX_OUTPUT_SIZE_MB * 1024 * 1024;
};

export const getMaxUploadSize = () => MAX_OUTPUT_SIZE_MB * 1024 * 1024;
