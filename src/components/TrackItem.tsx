import { Track } from '../hooks/useFetchArtistData';
import { clsx } from 'clsx';
import { Play, Pause, Heart } from 'lucide-react';

interface Props {
  track: Track;
  isPlaying: boolean;
  isCurrent: boolean;
  onClick: () => void;
}

export function TrackItem({ track, isPlaying, isCurrent, onClick }: Props) {
  return (
    <div 
      onClick={onClick}
      className={clsx(
        "group flex items-center gap-3 p-3 rounded-md border border-transparent transition-all cursor-pointer mb-2",
        isCurrent 
          ? "bg-cyber-primary/10 border-cyber-primary text-cyber-primary" 
          : "hover:bg-cyber-surface hover:border-cyber-secondary/50 text-gray-300"
      )}
    >
      <div className="relative w-10 h-10 flex-shrink-0 bg-black rounded overflow-hidden">
        <img src={track.artworkUrl60} alt="" className={clsx("w-full h-full object-cover", isCurrent && isPlaying && "opacity-50")} />
        {isCurrent && (
             <div className="absolute inset-0 flex items-center justify-center">
                 {isPlaying ? <Pause size={16} /> : <Play size={16} />}
             </div>
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate text-sm">{track.trackName}</div>
        <div className={clsx("text-xs truncate", isCurrent ? "text-cyber-primary/70" : "text-gray-500")}>
            {track.artistName}
        </div>
      </div>

      <button className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:text-cyber-primary">
          <Heart size={16} />
      </button>
    </div>
  );
}