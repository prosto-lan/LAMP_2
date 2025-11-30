import { useState, useRef, useEffect, useCallback } from 'react';
import useFetchArtistData, { Track } from './hooks/useFetchArtistData';
import { Search, Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, Volume2, Heart, Disc, ListMusic, ArrowLeft } from 'lucide-react';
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
const getRangeStyle = (value: number, max: number = 1) => {
    const percentage = (value / max) * 100;
    return {
        background: `linear-gradient(to right, #2dd4bf 0%, #2dd4bf ${percentage}%, #333333 ${percentage}%, #333333 100%)`
    };
};

function App() {
  const [searchTerm, setSearchTerm] = useState('Linkin Park');
  const [query, setQuery] = useState('Linkin Park');
  const { artist: searchArtist, tracks: searchTracks, albums: searchAlbums, loading: searchLoading } = useFetchArtistData(query);

  const [likedTracks, setLikedTracks] = useState<Track[]>(() => {
      const saved = localStorage.getItem('midisfy_liked');
      return saved ? JSON.parse(saved) : [];
  });

  // Sidebar Logic
  const [activeTab, setActiveTab] = useState<'my' | 'explore'>('explore');
  const [viewMode, setViewMode] = useState<'search' | 'album'>('search');
  const [albumTracks, setAlbumTracks] = useState<Track[]>([]);
  const [selectedAlbumName, setSelectedAlbumName] = useState('');

  // --- PLAYER STATE ---
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeQueue, setActiveQueue] = useState<Track[]>([]); // !!! Очередь воспроизведения !!!
  
  const [volume, setVolume] = useState(0.5);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(new Audio());

  useEffect(() => {
      localStorage.setItem('midisfy_liked', JSON.stringify(likedTracks));
  }, [likedTracks]);

  // --- AUDIO LOGIC ---
  
  // Функция для запуска трека с обновлением очереди
  const handlePlay = (track: Track, queue: Track[]) => {
      setCurrentTrack(track);
      setActiveQueue(queue); // Запоминаем, откуда играем (поиск, лайки или альбом)
      setIsPlaying(true);
  };

  // Переключение ВПЕРЕД
  const playNext = useCallback(() => {
      if (!currentTrack || activeQueue.length === 0) return;
      
      const currentIndex = activeQueue.findIndex(t => t.trackId === currentTrack.trackId);
      // Если это последний трек, идем в начало (зацикливание), либо останавливаемся
      const nextIndex = (currentIndex + 1) % activeQueue.length;
      
      setCurrentTrack(activeQueue[nextIndex]);
      setIsPlaying(true);
  }, [currentTrack, activeQueue]);

  // Переключение НАЗАД
  const playPrev = () => {
      if (!currentTrack || activeQueue.length === 0) return;

      // Если слушаем больше 3 секунд, просто возвращаем в начало трека
      if (currentTime > 3) {
          audioRef.current.currentTime = 0;
          return;
      }

      const currentIndex = activeQueue.findIndex(t => t.trackId === currentTrack.trackId);
      const prevIndex = (currentIndex - 1 + activeQueue.length) % activeQueue.length;
      
      setCurrentTrack(activeQueue[prevIndex]);
      setIsPlaying(true);
  };

  useEffect(() => {
    const audio = audioRef.current;
    audio.volume = volume;

    // Когда трек заканчивается, играем следующий
    const handleEnded = () => {
        playNext();
    };
    
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleMetadata = () => {
        if(audio.duration && isFinite(audio.duration)) {
            setDuration(audio.duration);
        }
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleMetadata);

    return () => {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('loadedmetadata', handleMetadata);
    };
  }, [playNext]); // playNext в зависимостях, чтобы автопереключение работало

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
        setActiveTab('explore');
        setViewMode('search');
    }
  };

  const playAlbum = async (collectionId: number, collectionName: string) => {
      setActiveTab('explore');
      setViewMode('album');
      setSelectedAlbumName(collectionName);
      setAlbumTracks([]);

      try {
          const res = await fetch(`https://itunes.apple.com/lookup?id=${collectionId}&entity=song`);
          const data = await res.json();
          const tracks = data.results
            .filter((item: any) => item.wrapperType === 'track')
            .map((t: any) => ({
                trackId: t.trackId,
                trackName: t.trackName,
                artistName: t.artistName,
                collectionName: t.collectionName,
                artworkUrl60: t.artworkUrl60,
                artworkUrl100: t.artworkUrl100,
                previewUrl: t.previewUrl, 
                trackTimeMillis: t.trackTimeMillis,
                releaseDate: t.releaseDate,
            }));

            setAlbumTracks(tracks);
            if (tracks.length > 0) {
                // Запускаем альбом и устанавливаем его как очередь
                handlePlay(tracks[0], tracks);
            }
      } catch (e) {
          console.error("Failed to load album", e);
          setViewMode('search');
      }
  };

  // Определяем, какой список сейчас отображается в сайдбаре
  const getSidebarList = () => {
      if (activeTab === 'my') return likedTracks;
      if (viewMode === 'album') return albumTracks;
      return searchTracks;
  };

  const sidebarList = getSidebarList();

  return (
    <div className="flex h-screen overflow-hidden bg-cyber-background text-white font-sans selection:bg-cyber-primary selection:text-black">
      
      {/* --- ЛЕВАЯ ПАНЕЛЬ --- */}
      <aside className="w-[400px] flex flex-col gap-6 p-6 border-r border-cyber-secondary/30 bg-cyber-background z-10 flex-shrink-0">
        
        <div className="flex bg-cyber-surface rounded-lg p-1 border border-cyber-secondary/50 flex-shrink-0">
            <button 
                onClick={() => setActiveTab('my')} 
                className={clsx("flex-1 py-2 text-sm rounded-md transition-all flex items-center justify-center gap-2", activeTab === 'my' ? "bg-cyber-primary text-black font-bold shadow-lg" : "text-cyber-dim hover:text-white")}
            >
                <Heart size={16} fill={activeTab === 'my' ? "black" : "none"} /> Мои треки
            </button>
            <button 
                onClick={() => { setActiveTab('explore'); setViewMode('search'); }} 
                className={clsx("flex-1 py-2 text-sm rounded-md transition-all flex items-center justify-center gap-2", activeTab === 'explore' ? "bg-cyber-primary text-black font-bold shadow-lg" : "text-cyber-dim hover:text-white")}
            >
                <Disc size={16} /> Обзор
            </button>
        </div>

        {activeTab === 'explore' && (
            <div className="flex flex-col items-center flex-shrink-0 transition-all duration-300">
                <div className="w-full aspect-square rounded-xl overflow-hidden border border-cyber-secondary shadow-[0_0_30px_rgba(45,212,191,0.1)] relative group">
                    <img 
                        src={currentTrack?.artworkUrl100?.replace('100x100', '600x600') || searchArtist?.artworkUrl100 || "https://via.placeholder.com/600"} 
                        alt="Cover" 
                        className="w-full h-full object-cover" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-tr from-black/60 to-transparent pointer-events-none"></div>
                </div>
                
                <div className="mt-6 text-center w-full px-2 relative">
                    {viewMode === 'album' && (
                        <button 
                            onClick={() => setViewMode('search')}
                            className="absolute left-0 top-1 text-cyber-primary hover:text-white text-xs flex items-center gap-1 uppercase tracking-wider font-bold"
                        >
                            <ArrowLeft size={12} /> Back
                        </button>
                    )}

                    <h1 className="text-xl font-bold text-white tracking-wide truncate">
                        {viewMode === 'album' ? selectedAlbumName : (currentTrack?.trackName || searchArtist?.artistName || '...')}
                    </h1>
                    <p className="text-cyber-primary mt-1 uppercase text-xs tracking-widest truncate">
                        {viewMode === 'album' ? 'Album Tracks' : (currentTrack?.artistName || searchArtist?.artistType || '')}
                    </p>
                </div>
            </div>
        )}

        {activeTab === 'my' && (
            <div className="flex-shrink-0 pb-2 border-b border-cyber-secondary/30">
                <h2 className="text-2xl font-bold text-cyber-primary">Liked Songs</h2>
                <p className="text-cyber-dim text-xs mt-1">{likedTracks.length} tracks saved</p>
            </div>
        )}

        {/* СПИСОК СЛЕВА (Используем handlePlay) */}
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {activeTab === 'explore' && searchLoading ? (
                <div className="text-center text-cyber-dim mt-10 animate-pulse text-xs uppercase tracking-widest">Loading...</div>
            ) : (
                sidebarList.length === 0 ? (
                    <div className="text-center text-cyber-dim mt-10 text-sm opacity-50 flex flex-col items-center gap-2">
                         <span>{viewMode === 'album' ? 'No tracks found' : 'List empty'}</span>
                    </div>
                ) : (
                    sidebarList.map(track => (
                        <TrackItem 
                            key={`side-${track.trackId}`} 
                            track={track} 
                            isPlaying={isPlaying} 
                            isCurrent={currentTrack?.trackId === track.trackId} 
                            isLiked={likedTracks.some(t => t.trackId === track.trackId)} 
                            onPlay={() => handlePlay(track, sidebarList)} 
                            onLike={(e) => toggleLike(e, track)} 
                        />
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

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 z-10">
            {searchLoading ? (
                [1, 2, 3, 4, 5].map(i => <div key={i} className="aspect-[3/4] bg-cyber-surface/30 rounded-lg animate-pulse border border-cyber-secondary/20"></div>)
            ) : (
                searchAlbums.map((album) => (
                    <Card 
                        key={album.collectionId} 
                        onClick={() => playAlbum(album.collectionId, album.collectionName)}
                        className="p-3 flex flex-col gap-3 group relative overflow-hidden border border-cyber-secondary/30 bg-cyber-surface/40 hover:bg-cyber-surface/80 transition-all shadow-lg cursor-pointer items-center active:scale-95 duration-150"
                    >
                        <div className="w-full aspect-square relative rounded-md overflow-hidden shadow-md">
                            <img src={album.artworkUrl100} alt={album.collectionName} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <div className="bg-cyber-primary rounded-full p-3 shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-transform">
                                    <Play fill="black" size={20} className="text-black ml-1" />
                                </div>
                            </div>
                        </div>
                        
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

        {/* СПИСОК СПРАВА (Используем handlePlay с searchTracks) */}
        <div className="flex-1 border border-cyber-secondary/30 rounded-2xl bg-cyber-surface/20 backdrop-blur-sm p-4 overflow-y-auto custom-scrollbar z-10">
            <h3 className="text-cyber-primary font-bold mb-4 uppercase text-xs tracking-wider flex items-center gap-2">
                <ListMusic size={14} /> Top Results for {searchArtist?.artistName || query}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
                 {searchTracks.map(track => (
                    <TrackItem 
                        key={`main-${track.trackId}`} 
                        track={track} 
                        isPlaying={isPlaying} 
                        isCurrent={currentTrack?.trackId === track.trackId} 
                        isLiked={likedTracks.some(t => t.trackId === track.trackId)} 
                        onPlay={() => handlePlay(track, searchTracks)} // <-- Важно: передаем searchTracks как очередь
                        onLike={(e) => toggleLike(e, track)} 
                    />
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
                     {/* Кнопка НАЗАД подключена */}
                     <button onClick={playPrev} className="text-white hover:text-cyber-primary transition-colors"><SkipBack size={20} fill="currentColor" /></button>
                     
                     <button onClick={togglePlay} className="w-10 h-10 rounded-full bg-cyber-primary text-black flex items-center justify-center hover:scale-105 transition-all shadow-[0_0_15px_rgba(45,212,191,0.5)] active:scale-95">
                        {isPlaying ? <Pause size={20} fill="black" /> : <Play size={20} fill="black" className="ml-1" />}
                     </button>
                     
                     {/* Кнопка ВПЕРЕД подключена */}
                     <button onClick={playNext} className="text-white hover:text-cyber-primary transition-colors"><SkipForward size={20} fill="currentColor" /></button>
                     <button className="text-cyber-dim hover:text-white transition-colors"><Repeat size={16} /></button>
                </div>
                
                {/* SEEK BAR */}
                <div className="w-full flex items-center gap-2 text-[10px] text-cyber-dim font-mono">
                    <span className="w-8 text-right">0:{(currentTime % 60).toFixed(0).padStart(2, '0')}</span>
                    <input 
                        type="range" 
                        min="0" 
                        max={duration || 30} 
                        value={currentTime} 
                        onChange={handleSeek}
                        style={getRangeStyle(currentTime, duration || 30)}
                        className="flex-1 h-1.5 appearance-none rounded-lg cursor-pointer focus:outline-none 
                        [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2 [&::-webkit-slider-thumb]:h-2 
                        [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full 
                        hover:[&::-webkit-slider-thumb]:w-3 hover:[&::-webkit-slider-thumb]:h-3 hover:[&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(45,212,191,0.8)] transition-all"
                    />
                    <span className="w-8">{duration ? `0:${duration.toFixed(0).padStart(2, '0')}` : '0:30'}</span>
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
                    style={getRangeStyle(volume, 1)}
                    className="w-24 h-1.5 appearance-none rounded-lg cursor-pointer focus:outline-none
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2 [&::-webkit-slider-thumb]:h-2 
                    [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full 
                    hover:[&::-webkit-slider-thumb]:w-3 hover:[&::-webkit-slider-thumb]:h-3 hover:[&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(45,212,191,0.8)] transition-all"
                />
            </div>
        </div>
      </main>
    </div>
  );
}

export default App;