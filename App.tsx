import { useState, useRef, useEffect } from 'react';
import useFetchArtistData, { Track } from './hooks/useFetchArtistData';
import { Search, Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, Volume2, Heart, Disc, ListMusic } from 'lucide-react';
import { Card } from './components/Card';
import { clsx } from 'clsx';

// --- КОМПОНЕНТ ТРЕКА ---
function TrackItem({ 
    track, 
    isPlaying, 
    isCurrent, 
    isLiked, 
    onPlay, 
    onLike 
}: { 
    track: Track; 
    isPlaying: boolean; 
    isCurrent: boolean; 
    isLiked: boolean;
    onPlay: () => void;
    onLike: (e: React.MouseEvent) => void;
}) {
  return (
    <div 
      onClick={onPlay}
      className={clsx(
        "group flex items-center gap-3 p-2 rounded-md border border-transparent transition-all cursor-pointer mb-1",
        isCurrent 
          ? "bg-cyber-primary/10 border-cyber-primary/50 text-cyber-primary" 
          : "hover:bg-cyber-surface hover:border-cyber-secondary/30 text-gray-300"
      )}
    >
      <div className="relative w-10 h-10 flex-shrink-0 bg-black rounded overflow-hidden">
        <img src={track.artworkUrl60} alt="" className={clsx("w-full h-full object-cover", isCurrent && isPlaying && "opacity-50")} />
        {isCurrent && (
             <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                 {isPlaying ? <Pause size={14} className="text-white" /> : <Play size={14} className="text-white" />}
             </div>
        )}
      </div>
      
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <div className={clsx("font-medium truncate text-sm leading-tight", isCurrent ? "text-cyber-primary" : "text-gray-200")}>
            {track.trackName}
        </div>
        <div className="text-[11px] truncate text-gray-500 group-hover:text-gray-400">
            {track.artistName}
        </div>
      </div>

      <button 
        onClick={onLike}
        className={clsx(
            "p-2 transition-all hover:scale-110",
            isLiked ? "text-cyber-primary opacity-100" : "text-gray-600 opacity-0 group-hover:opacity-100 hover:text-white"
        )}
      >
          <Heart size={16} fill={isLiked ? "currentColor" : "none"} />
      </button>
      
      <div className="text-xs text-gray-600 font-mono w-10 text-right">
        {track.trackTimeMillis ? (track.trackTimeMillis / 60000).toFixed(2).replace('.',':') : '--:--'}
      </div>
    </div>
  );
}

// --- СТИЛИ ДЛЯ ПОЛЗУНКОВ ---
const getRangeBackground = (value: number, max: number = 1) => {
    const percentage = (value / max) * 100;
    return {
        backgroundSize: `${percentage}% 100%`
    };
};

function App() {
  const [searchTerm, setSearchTerm] = useState('Slaugher to Prevail');
  const [query, setQuery] = useState('Slaugher to Prevail');
  const { artist: searchArtist, tracks: searchTracks, albums: searchAlbums, loading: searchLoading } = useFetchArtistData(query);

  const [likedTracks, setLikedTracks] = useState<Track[]>(() => {
      const saved = localStorage.getItem('midisfy_liked');
      return saved ? JSON.parse(saved) : [];
  });
  
  const [activeTab, setActiveTab] = useState<'my' | 'search'>('search');

  // Player
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const audioRef = useRef<HTMLAudioElement>(new Audio());

  useEffect(() => {
      localStorage.setItem('midisfy_liked', JSON.stringify(likedTracks));
  }, [likedTracks]);

  useEffect(() => {
    const audio = audioRef.current;
    audio.volume = volume;
    const handleEnded = () => setIsPlaying(false);
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleMetadata = () => {
        if(audio.duration && isFinite(audio.duration)) setDuration(audio.duration);
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleMetadata);

    return () => {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('loadedmetadata', handleMetadata);
    };
  }, []);

  useEffect(() => {
    if (currentTrack && currentTrack.previewUrl) {
        audioRef.current.src = currentTrack.previewUrl;
        audioRef.current.play()
            .then(() => setIsPlaying(true))
            .catch(e => console.error(e));
    }
  }, [currentTrack]);

  useEffect(() => {
    if (isPlaying) audioRef.current.play().catch(() => setIsPlaying(false));
    else audioRef.current.pause();
  }, [isPlaying]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      const time = parseFloat(e.target.value);
      setCurrentTime(time);
      audioRef.current.currentTime = time;
  };

  const toggleLike = (e: React.MouseEvent, track: Track) => {
      e.stopPropagation();
      const exists = likedTracks.some(t => t.trackId === track.trackId);
      if (exists) setLikedTracks(prev => prev.filter(t => t.trackId !== track.trackId));
      else setLikedTracks(prev => [...prev, track]);
  };

  const togglePlay = () => { if(currentTrack) setIsPlaying(!isPlaying); };
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if(searchTerm.trim()) {
        setQuery(searchTerm);
        setActiveTab('search');
    }
  };

  const sidebarList = activeTab === 'my' ? likedTracks : searchTracks;

  return (
    <div className="flex h-screen overflow-hidden bg-cyber-background text-white font-sans selection:bg-cyber-primary selection:text-black">
      
      {/* --- ЛЕВАЯ ПАНЕЛЬ --- */}
      <aside className="w-[400px] flex flex-col gap-6 p-6 border-r border-cyber-secondary/30 bg-cyber-background z-10 flex-shrink-0">
        <div className="flex bg-cyber-surface rounded-lg p-1 border border-cyber-secondary/50 flex-shrink-0">
            <button onClick={() => setActiveTab('my')} className={clsx("flex-1 py-2 text-sm rounded-md transition-all flex items-center justify-center gap-2", activeTab === 'my' ? "bg-cyber-primary text-black font-bold shadow-lg" : "text-cyber-dim hover:text-white")}>
                <Heart size={16} fill={activeTab === 'my' ? "black" : "none"} /> Мои треки
            </button>
            <button onClick={() => setActiveTab('search')} className={clsx("flex-1 py-2 text-sm rounded-md transition-all flex items-center justify-center gap-2", activeTab === 'search' ? "bg-cyber-primary text-black font-bold shadow-lg" : "text-cyber-dim hover:text-white")}>
                <Disc size={16} /> Результаты
            </button>
        </div>

        {activeTab === 'search' && (
            <div className="flex flex-col items-center flex-shrink-0 transition-all duration-300">
                <div className="w-full aspect-square rounded-xl overflow-hidden border border-cyber-secondary shadow-[0_0_30px_rgba(45,212,191,0.1)] relative group">
                    {currentTrack ? (
                        <img src={currentTrack.artworkUrl100.replace('100x100', '600x600')} alt="Cover" className="w-full h-full object-cover" />
                    ) : (
                        searchArtist ? (
                            <img src={searchArtist.artworkUrl100} alt="Artist" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-cyber-surface flex items-center justify-center text-cyber-dim">Search something</div>
                        )
                    )}
                    <div className="absolute inset-0 bg-gradient-to-tr from-black/60 to-transparent pointer-events-none"></div>
                </div>
                <div className="mt-6 text-center w-full px-2">
                    <h1 className="text-xl font-bold text-white tracking-wide truncate">{currentTrack?.trackName || searchArtist?.artistName || '...'}</h1>
                    <p className="text-cyber-primary mt-1 uppercase text-xs tracking-widest truncate">{currentTrack?.artistName || searchArtist?.artistType || ''}</p>
                </div>
            </div>
        )}

        {activeTab === 'my' && (
            <div className="flex-shrink-0 pb-2 border-b border-cyber-secondary/30">
                <h2 className="text-2xl font-bold text-cyber-primary">Liked Songs</h2>
                <p className="text-cyber-dim text-xs mt-1">{likedTracks.length} tracks saved</p>
            </div>
        )}

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {activeTab === 'search' && searchLoading ? (
                <div className="text-center text-cyber-dim mt-10 animate-pulse text-xs uppercase tracking-widest">Searching...</div>
            ) : (
                sidebarList.length === 0 ? (
                    <div className="text-center text-cyber-dim mt-10 text-sm opacity-50 flex flex-col items-center gap-2">
                        {activeTab === 'my' ? <span>No liked songs yet</span> : <span>No results found</span>}
                    </div>
                ) : (
                    sidebarList.map(track => (
                        <TrackItem key={`side-${track.trackId}`} track={track} isPlaying={isPlaying} isCurrent={currentTrack?.trackId === track.trackId} isLiked={likedTracks.some(t => t.trackId === track.trackId)} onPlay={() => setCurrentTrack(track)} onLike={(e) => toggleLike(e, track)} />
                    ))
                )
            )}
        </div>
      </aside>

      {/* --- ПРАВАЯ ПАНЕЛЬ --- */}
      <main className="flex-1 flex flex-col p-6 gap-6 relative overflow-hidden">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-cyber-primary/5 rounded-full blur-[100px] pointer-events-none"></div>

        <form onSubmit={handleSearch} className="relative z-20">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-cyber-dim" size={20} />
            <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search artists, albums, tracks..." className="w-full bg-cyber-surface/50 border border-cyber-secondary/50 rounded-xl py-4 pl-12 pr-4 text-white placeholder-cyber-secondary/70 focus:outline-none focus:border-cyber-primary focus:shadow-[0_0_15px_rgba(45,212,191,0.2)] transition-all backdrop-blur-md" />
        </form>

        {/* --- АЛЬБОМЫ (ЦЕНТРИРОВАННЫЙ ТЕКСТ + 5 ШТУК) --- */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 z-10">
            {searchLoading ? (
                [1, 2, 3, 4, 5].map(i => <div key={i} className="aspect-[3/4] bg-cyber-surface/30 rounded-lg animate-pulse border border-cyber-secondary/20"></div>)
            ) : (
                searchAlbums.map((album) => (
                    <Card key={album.collectionId} className="p-3 flex flex-col gap-3 group relative overflow-hidden border border-cyber-secondary/30 bg-cyber-surface/40 hover:bg-cyber-surface/80 transition-all shadow-lg cursor-pointer items-center">
                        {/* Картинка */}
                        <div className="w-full aspect-square relative rounded-md overflow-hidden shadow-md">
                            <img src={album.artworkUrl100} alt={album.collectionName} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        </div>
                        
                        {/* Информация (По центру) */}
                        <div className="flex flex-col gap-1 w-full text-center">
                            <div className="font-bold text-sm text-white leading-tight truncate px-1" title={album.collectionName}>
                                {album.collectionName}
                            </div>
                            <div className="text-xs text-cyber-dim truncate px-1">
                                {album.artistName}
                            </div>
                            <div className="text-[10px] text-cyber-primary font-mono mt-1">
                                {new Date(album.releaseDate).getFullYear()}
                            </div>
                        </div>
                    </Card>
                ))
            )}
        </div>

        <div className="flex-1 border border-cyber-secondary/30 rounded-2xl bg-cyber-surface/20 backdrop-blur-sm p-4 overflow-y-auto custom-scrollbar z-10">
            <h3 className="text-cyber-primary font-bold mb-4 uppercase text-xs tracking-wider flex items-center gap-2">
                <ListMusic size={14} /> Top Results for {searchArtist?.artistName || query}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
                 {searchTracks.map(track => (
                    <TrackItem key={`main-${track.trackId}`} track={track} isPlaying={isPlaying} isCurrent={currentTrack?.trackId === track.trackId} isLiked={likedTracks.some(t => t.trackId === track.trackId)} onPlay={() => setCurrentTrack(track)} onLike={(e) => toggleLike(e, track)} />
                ))}
            </div>
        </div>

        {/* --- ПЛЕЕР --- */}
        <div className="h-[90px] bg-cyber-surface/90 border border-cyber-secondary rounded-2xl flex items-center justify-between px-6 shadow-2xl backdrop-blur-xl z-20 mt-auto">
            
            <div className="flex items-center gap-4 w-1/3">
                 {currentTrack && (
                     <img src={currentTrack.artworkUrl60} className="w-12 h-12 rounded bg-black/50" alt="" />
                 )}
                 <div className="flex flex-col overflow-hidden">
                     <span className="font-bold text-white truncate text-sm">{currentTrack?.trackName || 'Not Playing'}</span>
                     <span className="text-xs text-cyber-dim truncate">{currentTrack?.artistName || '...'}</span>
                 </div>
            </div>

            <div className="flex flex-col items-center gap-2 w-1/3">
                <div className="flex items-center gap-6">
                     <button className="text-cyber-dim hover:text-white transition-colors"><Shuffle size={16} /></button>
                     <button className="text-white hover:text-cyber-primary transition-colors"><SkipBack size={20} fill="currentColor" /></button>
                     <button onClick={togglePlay} className="w-10 h-10 rounded-full bg-cyber-primary text-black flex items-center justify-center hover:scale-105 transition-all shadow-[0_0_15px_rgba(45,212,191,0.5)] active:scale-95">
                        {isPlaying ? <Pause size={20} fill="black" /> : <Play size={20} fill="black" className="ml-1" />}
                     </button>
                     <button className="text-white hover:text-cyber-primary transition-colors"><SkipForward size={20} fill="currentColor" /></button>
                     <button className="text-cyber-dim hover:text-white transition-colors"><Repeat size={16} /></button>
                </div>
                
                <div className="w-full flex items-center gap-2 text-[10px] text-cyber-dim font-mono">
                    <span className="w-8 text-right">0:{(currentTime % 60).toFixed(0).padStart(2, '0')}</span>
                    <input 
                        type="range" 
                        min="0" 
                        max={duration} 
                        value={currentTime} 
                        onChange={handleSeek}
                        style={getRangeBackground(currentTime, duration)}
                        className="flex-1 h-1 appearance-none bg-cyber-background rounded-lg cursor-pointer focus:outline-none 
                        bg-gradient-to-r from-cyber-primary to-cyber-primary bg-no-repeat
                        [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:h-0 
                        hover:[&::-webkit-slider-thumb]:w-3 hover:[&::-webkit-slider-thumb]:h-3 hover:[&::-webkit-slider-thumb]:bg-white hover:[&::-webkit-slider-thumb]:rounded-full hover:[&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(255,255,255,0.8)] transition-all"
                    />
                    <span className="w-8">0:30</span>
                </div>
            </div>

            <div className="w-1/3 flex justify-end items-center gap-3 group">
                <Volume2 size={18} className="text-cyber-dim group-hover:text-white transition-colors" />
                <input 
                    type="range" 
                    min="0" 
                    max="1" 
                    step="0.01" 
                    value={volume}
                    onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setVolume(val);
                        audioRef.current.volume = val;
                    }}
                    style={getRangeBackground(volume, 1)}
                    className="w-24 h-1 appearance-none bg-cyber-background rounded-lg cursor-pointer focus:outline-none
                    bg-gradient-to-r from-cyber-primary to-cyber-primary bg-no-repeat
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full hover:[&::-webkit-slider-thumb]:scale-125 transition-all"
                />
            </div>
        </div>
      </main>
    </div>
  );
}

export default App;