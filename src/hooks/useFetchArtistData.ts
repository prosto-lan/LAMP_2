import { useState, useEffect } from 'react';

export interface Track {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName: string;
  artworkUrl60: string;
  artworkUrl100: string;
  previewUrl: string;
  releaseDate: string;
  trackTimeMillis: number;
}

export interface Artist {
  artistName: string;
  artworkUrl100: string;
  artistType: string;
}

export interface Album {
  collectionId: number;
  collectionName: string;
  artworkUrl100: string;
  releaseDate: string;
  artistName: string;
}

interface FetchResult {
  artist: Artist | null;
  tracks: Track[];
  albums: Album[];
  loading: boolean;
  error: string | null;
}

function useFetchArtistData(query: string): FetchResult {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!query.trim()) return;

      try {
        setLoading(true);
        setError(null);
        setArtist(null);
        setTracks([]);
        setAlbums([]);

        // 1. Артист
        const artistRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=musicArtist&limit=1`);
        const artistData = await artistRes.json();

        if (!artistData.results || artistData.results.length === 0) {
            setError(`Artist "${query}" not found.`);
            setLoading(false);
            return;
        }

        const artistNode = artistData.results[0];
        
        // 2. Треки
        const tracksRes = await fetch(`https://itunes.apple.com/lookup?id=${artistNode.artistId}&entity=song&limit=20`);
        const tracksData = await tracksRes.json();

        const formattedTracks: Track[] = tracksData.results
          .filter((item: any) => item.wrapperType === 'track')
          .map((track: any) => ({
            trackId: track.trackId,
            trackName: track.trackName,
            artistName: track.artistName,
            collectionName: track.collectionName,
            artworkUrl60: track.artworkUrl60,
            artworkUrl100: track.artworkUrl100,
            previewUrl: track.previewUrl, 
            trackTimeMillis: track.trackTimeMillis,
            releaseDate: track.releaseDate,
          }));

        setTracks(formattedTracks);

        // 3. Альбомы (ЛИМИТ 5)
        const albumsRes = await fetch(`https://itunes.apple.com/lookup?id=${artistNode.artistId}&entity=album&limit=5`);
        const albumsData = await albumsRes.json();

        const formattedAlbums: Album[] = albumsData.results
            .filter((item: any) => item.wrapperType === 'collection')
            .map((album: any) => ({
                collectionId: album.collectionId,
                collectionName: album.collectionName,
                artworkUrl100: album.artworkUrl100?.replace('100x100bb', '600x600bb'),
                releaseDate: album.releaseDate,
                artistName: album.artistName
            }));
            
        setAlbums(formattedAlbums);

        // 4. Фото артиста
        let finalArtwork = "https://via.placeholder.com/600x600/052e2b/2dd4bf?text=No+Image";
        if (formattedAlbums.length > 0) {
           finalArtwork = formattedAlbums[0].artworkUrl100;
        } else if (formattedTracks.length > 0 && formattedTracks[0].artworkUrl100) {
           finalArtwork = formattedTracks[0].artworkUrl100.replace('100x100bb', '600x600bb');
        }

        setArtist({
            artistName: artistNode.artistName,
            artworkUrl100: finalArtwork,
            artistType: artistNode.primaryGenreName || 'Music Artist',
        });

      } catch (err) {
        setError("Failed to fetch data.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [query]);

  return { artist, tracks, albums, loading, error };
}

export default useFetchArtistData;