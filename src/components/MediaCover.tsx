import { useEffect, useState } from 'react';
import { BookOpen, Film, PlayCircle } from 'lucide-react';
import {
  COVER_IMAGES,
  CoverKey,
  getDefaultCoverKey,
  MediaType,
} from '../types/media';
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
} from '../lib/youtube';

interface MediaCoverProps {
  title: string;
  type: MediaType;
  coverKey: CoverKey;
  youtubeUrl?: string;
  className?: string;
}

export function MediaCover({
  title,
  type,
  coverKey,
  youtubeUrl,
  className = '',
}: MediaCoverProps) {
  const youtubeId = type === 'youtube' && youtubeUrl ? extractYouTubeVideoId(youtubeUrl) : null;
  const ytThumb = youtubeId ? getYouTubeThumbnailUrl(youtubeId) : null;

  const [ytFailed, setYtFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  useEffect(() => {
    setYtFailed(false);
  }, [ytThumb]);

  const resolvedKey = coverKey === 'none' ? getDefaultCoverKey(type) : coverKey;
  const localSrc = COVER_IMAGES[resolvedKey];
  const src = ytThumb && !ytFailed ? ytThumb : localSrc;

  if (fallbackFailed || !src) {
    const Icon = type === 'film' ? Film : type === 'book' ? BookOpen : PlayCircle;

    return (
      <div
        className={`relative overflow-hidden bg-[#181818] dark:bg-[#161616] flex flex-col items-center justify-center p-5 text-center ${className}`}
      >
        <Icon className="w-5 h-5 text-white/40 mb-2.5" strokeWidth={1.5} />
        <span className="font-display text-sm text-white/80 line-clamp-2 leading-snug">
          {title}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EFEFEF] dark:bg-[#161616] ${className}`}>
      <img
        src={src}
        alt={`Sampul ${title}`}
        referrerPolicy="no-referrer"
        onError={() => {
          if (ytThumb && !ytFailed) {
            setYtFailed(true);
          } else {
            setFallbackFailed(true);
          }
        }}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
